import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  readTextBodyLimited,
  RequestBodyTooLargeError,
} from "../_shared/http.ts";
import { deleteOwnedStorageObjects } from "../_shared/account-deletion.ts";

// Administrator account management.
//
// There was no way to edit or delete an Academy account. Postgres cannot call
// the GoTrue admin API, and the service role key must never reach the browser,
// so this has to be an Edge Function: it verifies the caller is an administrator
// using their own token, then performs the mutation with the service role.
//
// The same rule as academy_primary_admin_id applies here. The account owner is
// identified by a pinned user id rather than an address comparison, because an
// address comparison could not be trusted to match consistently on this
// database. Deleting or demoting the owner, or an administrator deleting
// themselves, would leave nobody able to administer the Academy.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
    },
  });

type Action =
  | "check_email"
  | "update"
  | "delete"
  | "self_delete"
  | "create_student"
  | "create_staff"
  | "list_student_requests"
  | "approve_student_request"
  | "reject_student_request";
const MAX_REQUEST_BYTES = 16_384;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function deleteOwnedStorage(
  service: ReturnType<typeof createClient>,
  userId: string,
) {
  return await deleteOwnedStorageObjects(
    service as unknown as Parameters<typeof deleteOwnedStorageObjects>[0],
    userId,
  );
}

async function markDeletionStage(
  service: ReturnType<typeof createClient>,
  targetUserId: string,
  stage: string,
) {
  let lastResult: { error: unknown | null } = { error: null };
  for (let attempt = 0; attempt < 3; attempt += 1) {
    lastResult = await service.rpc("academy_mark_account_deletion_in_progress", {
      p_target_user_id: targetUserId,
      p_stage: stage,
    });
    if (!lastResult.error) return lastResult;
  }
  return lastResult;
}

async function markDeletionResult(
  service: ReturnType<typeof createClient>,
  targetUserId: string,
  status: "failed" | "completed",
  stage: string,
  failureReason: string | null,
) {
  let lastResult: { error: unknown | null } = { error: null };
  for (let attempt = 0; attempt < 3; attempt += 1) {
    lastResult = await service.rpc("academy_mark_account_deletion_result", {
      p_target_user_id: targetUserId,
      p_status: status,
      p_stage: stage,
      p_failure_reason: failureReason,
    });
    if (!lastResult.error) return lastResult;
  }
  return lastResult;
}

async function revokeAccountSessions(
  service: ReturnType<typeof createClient>,
  targetUserId: string,
) {
  const admin = service.auth.admin as typeof service.auth.admin & {
    signOut?: (userId: string, scope?: "global" | "local" | "others") => Promise<{ error: unknown | null }>;
  };
  if (typeof admin.signOut !== "function") {
    return { error: "Session revocation is unavailable." };
  }
  return await admin.signOut(targetUserId, "global");
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "POST required" }, 405);

  const authorization = request.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!authorization || !supabaseUrl || !anonKey || !serviceKey)
    return json({ error: "Authentication or Supabase configuration is missing." }, 401);

  // Verify with the caller's own token so RLS applies, rather than trusting the
  // body about who is calling.
  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const { data: userResult } = await callerClient.auth.getUser();
  if (!userResult.user) return json({ error: "Authentication required." }, 401);

  const { data: isAdmin } = await callerClient.rpc("academy_is_admin");

  let input: {
    action?: Action;
    target_user_id?: string;
    display_name?: string;
    email?: string;
    role?: string;
    school_id?: string | null;
    state?: string | null;
    city?: string | null;
    student_level?: string | null;
    reason?: string;
    password?: string;
    temp_password?: string;
    possible_duplicate_override?: boolean;
    course_id?: string | null;
    request_id?: string;
    review_note?: string;
  };
  try {
    input = JSON.parse(await readTextBodyLimited(request, MAX_REQUEST_BYTES));
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) {
      return json({ error: error.message }, 413);
    }
    return json({ error: "Malformed JSON" }, 400);
  }
  if (!input || typeof input !== "object" || Array.isArray(input))
    return json({ error: "A JSON object is required." }, 400);

  let action = input.action;
  const target = input.target_user_id;
  let requestId: string | null = null;

  const service = createClient(supabaseUrl, serviceKey);
  const { data: primaryAdminId, error: primaryAdminError } = await service.rpc(
    "academy_primary_admin_id",
  );
  if (primaryAdminError || !primaryAdminId)
    return json({ error: "Primary administrator identity could not be verified." }, 500);
  if (action === "self_delete") {
    if (userResult.user.id === primaryAdminId)
      return json({ error: "The primary administrator account cannot be self-deleted." }, 403);
    const reason = String(input.reason ?? "").trim();
    if (!reason || reason.length > 500)
      return json({ error: "A deletion reason under 500 characters is required." }, 400);
    const password = String(input.password ?? "");
    if (!password)
      return json({ error: "Confirm your current password to delete the account." }, 400);
    if (!userResult.user.email)
      return json({ error: "Password confirmation is unavailable for this account." }, 400);
    const { error: passwordError } = await callerClient.auth.signInWithPassword({
      email: userResult.user.email,
      password,
    });
    if (passwordError)
      return json({ error: "Password confirmation failed. The account was not changed." }, 401);

    const markStorage = await markDeletionStage(
      service,
      userResult.user.id,
      "storage_pending",
    );
    if (markStorage.error)
      return json({ error: "The deletion request could not be started safely." }, 500);

    const storageResult = await deleteOwnedStorage(service, userResult.user.id);
    if (storageResult.error) {
      const stateResult = await markDeletionResult(
        service,
        userResult.user.id,
        "failed",
        "storage_failed",
        storageResult.error,
      );
      if (stateResult.error)
        return json({ error: "Deletion failed and the failure state could not be recorded." }, 500);
      return json({ error: "Your account could not be fully deleted because owned files could not be removed. Please try again." }, 500);
    }

    const markDatabase = await markDeletionStage(
      service,
      userResult.user.id,
      "database_pending",
    );
    if (markDatabase.error)
      return json({ error: "The database deletion stage could not be started." }, 500);

    const { error: cleanupError } = await service.rpc(
      "academy_delete_account_data",
      { p_target_user_id: userResult.user.id },
    );
    if (cleanupError) {
      const stateResult = await markDeletionResult(
        service,
        userResult.user.id,
        "failed",
        "database_failed",
        "Database cleanup failed.",
      );
      if (stateResult.error)
        return json({ error: "Database cleanup failed and the recovery state could not be recorded." }, 500);
      return json({ error: "Your account data could not be fully deleted. Please try again." }, 500);
    }

    const markAuth = await markDeletionStage(
      service,
      userResult.user.id,
      "auth_pending",
    );
    if (markAuth.error)
      return json({ error: "The authentication deletion stage could not be started." }, 500);

    const { error: deleteError } = await service.auth.admin.deleteUser(userResult.user.id);
    if (deleteError) {
      const stateResult = await markDeletionResult(
        service,
        userResult.user.id,
        "failed",
        "auth_failed",
        "Authentication identity deletion failed.",
      );
      if (stateResult.error)
        return json({ error: "Authentication deletion failed and the recovery state could not be recorded." }, 500);
      return json({ error: "The account could not be fully deleted. Please try again." }, 500);
    }
    const completion = await markDeletionResult(
      service,
      userResult.user.id,
      "completed",
      "completed",
      null,
    );
    if (completion.error)
      return json({ error: "The account was deleted, but its completion state could not be recorded. Contact an administrator." }, 500);
    return json({ deleted: true, user_id: userResult.user.id });
  }
  const signupActions = [
    "list_student_requests",
    "approve_student_request",
    "reject_student_request",
  ];
  let assignedSignupSchoolId: string | null = null;
  if (signupActions.includes(action ?? "") && userResult.user.id !== primaryAdminId) {
    const [{ data: isTeacher, error: teacherError }, { data: isSchoolAdmin, error: schoolAdminError }] =
      await Promise.all([
        callerClient.rpc("academy_is_teacher"),
        callerClient.rpc("academy_is_school_admin"),
      ]);
    if (teacherError || schoolAdminError)
      return json({ error: "Signup review access could not be verified." }, 500);
    if (!isTeacher && !isSchoolAdmin)
      return json({ error: "You are not assigned to review student signups." }, 403);

    const assignmentTable = isTeacher
      ? "academy_teacher_schools"
      : "academy_school_admins";
    const { data: assignment, error: assignmentError } = await service
      .from(assignmentTable)
      .select("school_id")
      .eq("user_id", userResult.user.id)
      .maybeSingle();
    if (assignmentError)
      return json({ error: `Your assigned school could not be verified: ${assignmentError.message}` }, 500);
    if (!assignment?.school_id)
      return json({ error: "A school assignment is required to review student signups." }, 403);
    const { data: activeSchool, error: schoolError } = await service
      .from("academy_schools")
      .select("id")
      .eq("id", assignment.school_id)
      .eq("is_active", true)
      .maybeSingle();
    if (schoolError)
      return json({ error: `Your assigned school could not be verified: ${schoolError.message}` }, 500);
    if (!activeSchool)
      return json({ error: "Signup review is unavailable because your assigned school is inactive." }, 403);
    assignedSignupSchoolId = assignment.school_id;
  } else if (!isAdmin) {
    return json({ error: "Only the primary administrator can manage accounts." }, 403);
  }

  const restoreStudentRequest = async () => {
    if (!requestId) return null;
    const { error } = await service
      .from("academy_student_requests")
      .update({
        status: "pending",
        student_id: null,
        reviewed_by: null,
        reviewed_at: null,
      })
      .eq("id", requestId)
      .eq("status", "processing");
    return error;
  };

  if (action === "list_student_requests") {
    let query = service
      .from("academy_student_requests")
      .select(
        "id, display_name, email, course_id, status, created_at, academy_schools(name), academy_courses(title)",
      )
      .eq("status", "pending")
      .order("created_at", { ascending: true });
    if (assignedSignupSchoolId)
      query = query.eq("school_id", assignedSignupSchoolId);
    const { data, error } = await query;
    if (error)
      return json({ error: `Student requests could not be loaded: ${error.message}` }, 500);
    return json({ requests: data ?? [] });
  }

  if (action === "reject_student_request") {
    const id = String(input.request_id ?? "");
    const reviewNote = String(input.review_note ?? "").trim();
    if (!UUID_PATTERN.test(id))
      return json({ error: "A valid student request is required." }, 400);
    if (reviewNote.length > 500)
      return json({ error: "Keep the review note under 500 characters." }, 400);

    if (assignedSignupSchoolId) {
      const { data: scopedRequest, error: scopeError } = await service
        .from("academy_student_requests")
        .select("id")
        .eq("id", id)
        .eq("school_id", assignedSignupSchoolId)
        .eq("status", "pending")
        .maybeSingle();
      if (scopeError)
        return json({ error: `The request scope could not be verified: ${scopeError.message}` }, 500);
      if (!scopedRequest)
        return json({ error: "That request is not available in your assigned school." }, 403);
    }

    let rejection = service
      .from("academy_student_requests")
      .update({
        status: "rejected",
        reviewed_by: userResult.user.id,
        reviewed_at: new Date().toISOString(),
        review_note: reviewNote || null,
      })
      .eq("id", id)
      .eq("status", "pending");
    if (assignedSignupSchoolId)
      rejection = rejection.eq("school_id", assignedSignupSchoolId);
    const { data, error } = await rejection.select("id").maybeSingle();
    if (error)
      return json({ error: `The student request could not be rejected: ${error.message}` }, 500);
    if (!data)
      return json({ error: "This request has already been reviewed." }, 409);
    return json({ rejected: true, request_id: id });
  }

  if (action === "approve_student_request") {
    requestId = String(input.request_id ?? "");
    const password = String(input.temp_password ?? "");
    if (!UUID_PATTERN.test(requestId))
      return json({ error: "A valid student request is required." }, 400);
    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    )
      return json(
        { error: "Set a temporary password with at least 8 characters, including uppercase, lowercase, a number, and a symbol." },
        400,
      );

    const { data: pendingRequest, error: requestError } = await service
      .from("academy_student_requests")
      .select("id, display_name, email, school_id, course_id")
      .eq("id", requestId)
      .eq("status", "pending")
      .maybeSingle();
    if (requestError)
      return json({ error: `The student request could not be loaded: ${requestError.message}` }, 500);
    if (!pendingRequest)
      return json({ error: "This request has already been reviewed." }, 409);
    if (
      assignedSignupSchoolId &&
      pendingRequest.school_id !== assignedSignupSchoolId
    )
      return json({ error: "That request is not available in your assigned school." }, 403);

    let claim = service
      .from("academy_student_requests")
      .update({ status: "processing" })
      .eq("id", requestId)
      .eq("status", "pending");
    if (assignedSignupSchoolId)
      claim = claim.eq("school_id", assignedSignupSchoolId);
    const { data: claimedRequest, error: claimError } = await claim
      .select("id")
      .maybeSingle();
    if (claimError)
      return json({ error: `The request could not be reserved for approval: ${claimError.message}` }, 500);
    if (!claimedRequest)
      return json({ error: "Another administrator action is already reviewing this request." }, 409);

    input.display_name = pendingRequest.display_name;
    input.email = pendingRequest.email;
    input.school_id = pendingRequest.school_id;
    input.course_id = pendingRequest.course_id;
    input.temp_password = password;
    action = "create_student";
  }

  // Lets an administrator see that an address is already taken before trying,
  // which is the duplicate case the signup form cannot report honestly without
  // disclosing who holds the account.
  if (action === "check_email") {
    const email = String(input.email ?? "").trim().toLowerCase();
    if (
      email.length > 254 ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
    ) return json({ error: "A valid email address is required." }, 400);

    const { data: adminRow } = await service
      .from("academy_profiles")
      .select("id, display_name, role")
      .eq("email", email)
      .maybeSingle();

    let authExists = false;
    let confirmed = false;
    if (adminRow) {
      const { data: authRow } = await service.auth.admin.getUserById(adminRow.id);
      authExists = Boolean(authRow?.user);
      confirmed = Boolean(authRow?.user?.email_confirmed_at);
    }

    return json({
      exists: Boolean(adminRow),
      has_account: authExists,
      email_confirmed: confirmed,
      display_name: adminRow?.display_name ?? null,
      role: adminRow?.role ?? null,
    });
  }

  if (action === "create_staff") {
    const displayName = String(input.display_name ?? "").trim();
    const password = String(input.temp_password ?? "");
    if (!displayName || displayName.length > 120)
      return json({ error: "A name between 1 and 120 characters is required." }, 400);
    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    )
      return json(
        { error: "The password must have at least 8 characters, including uppercase, lowercase, a number, and a symbol." },
        400,
      );

    const { data: staffNumber, error: numberError } = await service.rpc(
      "academy_next_staff_number",
    );
    if (numberError || !staffNumber)
      return json(
        { error: `A staff ID could not be generated: ${numberError?.message ?? "No ID was returned."}` },
        500,
      );

    const { data: created, error: createError } =
      await service.auth.admin.createUser({
        email: `${String(staffNumber).toLowerCase()}@staff.algorise.invalid`,
        password,
        email_confirm: true,
        user_metadata: { display_name: displayName },
        app_metadata: { academy_account_type: "staff" },
      });
    if (createError || !created.user)
      return json(
        { error: `The staff account could not be created: ${createError?.message ?? "No account was returned."}` },
        400,
      );

    const { error: profileError } = await service
      .from("academy_profiles")
      .update({
        display_name: displayName,
        role: "teacher",
        email: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", created.user.id);
    const { error: staffError } = profileError
      ? { error: null }
      : await service.from("academy_staff_accounts").insert({
          user_id: created.user.id,
          staff_number: staffNumber,
          created_by: userResult.user.id,
        });

    if (profileError || staffError) {
      const { error: cleanupError } = await service.auth.admin.deleteUser(
        created.user.id,
      );
      const failure = profileError
        ? `The staff profile could not be saved: ${profileError.message}`
        : `The staff ID could not be saved: ${staffError?.message}`;
      return json(
        {
          error: cleanupError
            ? `${failure}. The new auth account also could not be removed: ${cleanupError.message}`
            : failure,
        },
        500,
      );
    }

    const { error: staffAuditError } = await service
      .from("academy_registration_audit")
      .insert({
        actor_id: userResult.user.id,
        student_id: created.user.id,
        registration_number: String(staffNumber),
        action: "staff_account_created",
        metadata: { display_name: displayName },
      });
    if (staffAuditError) {
      const { error: cleanupError } = await service.auth.admin.deleteUser(
        created.user.id,
      );
      return json(
        {
          error: cleanupError
            ? `The staff account was created, but its audit record could not be saved: ${staffAuditError.message}. The account could not be removed: ${cleanupError.message}`
            : `The staff account was removed because its audit record could not be saved: ${staffAuditError.message}`,
        },
        500,
      );
    }
    return json({
      user_id: created.user.id,
      display_name: displayName,
      staff_number: staffNumber,
    });
  }

  if (action === "create_student") {
    if (!isAdmin && !requestId)
      return json({ error: "Only the primary administrator can create student accounts manually." }, 403);
    const displayName = String(input.display_name ?? "").trim();
    const email = String(input.email ?? "").trim().toLowerCase();
    const password = String(input.temp_password ?? "");
    const schoolId = String(input.school_id ?? "");
    const courseId = input.course_id ? String(input.course_id) : null;
    const requestAwareError = async (message: string, status: number) => {
      const restoreError = await restoreStudentRequest();
      return json(
        {
          error: restoreError
            ? `${message} The request could not be returned to the review queue: ${restoreError.message}`
            : message,
        },
        restoreError ? 500 : status,
      );
    };

    if (!displayName || displayName.length > 120)
      return requestAwareError("A name between 1 and 120 characters is required.", 400);
    if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return requestAwareError("A valid email address is required.", 400);
    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    )
      return requestAwareError(
        "The temporary password must have at least 8 characters, including uppercase, lowercase, a number, and a symbol.",
        400,
      );
    if (!UUID_PATTERN.test(schoolId))
      return requestAwareError("Select an active school.", 400);
    if (courseId && !UUID_PATTERN.test(courseId))
      return requestAwareError("Select a valid course or leave it unassigned.", 400);

    const { data: school, error: schoolError } = await service
      .from("academy_schools")
      .select("id, code, name, state, city")
      .eq("id", schoolId)
      .eq("is_active", true)
      .maybeSingle();
    if (schoolError)
      return requestAwareError(`School could not be verified: ${schoolError.message}`, 500);
    if (!school)
      return requestAwareError("That school is unavailable. Choose an active school.", 400);

    if (courseId) {
      const { data: course, error: courseError } = await service
        .from("academy_courses")
        .select("id")
        .eq("id", courseId)
        .eq("is_active", true)
        .maybeSingle();
      if (courseError)
        return requestAwareError(`Course could not be verified: ${courseError.message}`, 500);
      if (!course)
        return requestAwareError("That course is unavailable. Choose an active course.", 400);
    }

    const { data: schoolStudents, error: duplicateCheckError } = await service
      .from("academy_profiles")
      .select("id, display_name")
      .eq("school_id", schoolId)
      .eq("role", "student");
    if (duplicateCheckError)
      return requestAwareError(
        `Possible duplicate students could not be checked: ${duplicateCheckError.message}`,
        500,
      );
    const normalizeName = (value: string) =>
      value.trim().replace(/\s+/g, " ").toLowerCase();
    const possibleDuplicate = (schoolStudents ?? []).find(
      (student) => normalizeName(student.display_name ?? "") === normalizeName(displayName),
    );
    if (possibleDuplicate && !input.possible_duplicate_override && !requestId)
      return requestAwareError(
        "A student with the same name is already recorded at this school. Review the existing account before confirming this may be a different student.",
        409,
      );

    const { data: created, error: createError } =
      await service.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          display_name: displayName,
          school_code: school.code,
        },
      });
    const createdUser = created.user;
    if (createError || !createdUser)
      return requestAwareError(
        `Student account could not be created: ${createError?.message ?? "No account was returned."}`,
        400,
      );

    const cleanupCreatedUser = async () => {
      const { error: cleanupError } = await service.auth.admin.deleteUser(
        createdUser.id,
      );
      const restoreError = cleanupError ? null : await restoreStudentRequest();
      return { cleanupError, restoreError };
    };
    const rollbackCreatedUser = async (message: string) => {
      const { cleanupError, restoreError } = await cleanupCreatedUser();
      return json(
        {
          error: cleanupError
            ? `${message} Automatic account cleanup also failed: ${cleanupError.message}`
            : restoreError
              ? `${message} The account was removed, but the request could not be returned to the review queue: ${restoreError.message}`
              : message,
        },
        500,
      );
    };

    if (courseId) {
      const { error: assignmentError } = await callerClient.rpc(
        "academy_assign_student_course",
        {
          target_student_id: createdUser.id,
          target_course_id: courseId,
        },
      );
      if (assignmentError) {
        return rollbackCreatedUser(
          `The course could not be assigned, so the new account was removed: ${assignmentError.message}`,
        );
      }
    }

    const { data: profile, error: profileError } = await service
      .from("academy_profiles")
      .select("registration_code_id")
      .eq("id", createdUser.id)
      .maybeSingle();
    if (profileError || !profile?.registration_code_id) {
      return rollbackCreatedUser(
        `The registration number could not be verified, so the new account was removed: ${profileError?.message ?? "Registration number not assigned."}`,
      );
    }

    const { data: registration, error: registrationError } = await service
      .from("academy_registration_codes")
      .select("registration_number")
      .eq("id", profile.registration_code_id)
      .maybeSingle();
    if (registrationError || !registration?.registration_number) {
      return rollbackCreatedUser(
        `The registration number could not be retrieved, so the new account was removed: ${registrationError?.message ?? "Registration number unavailable."}`,
      );
    }

    const { data: deletionAudit, error: auditError } = await service
      .from("academy_registration_audit")
      .insert({
        actor_id: userResult.user.id,
        student_id: createdUser.id,
        registration_code_id: profile.registration_code_id,
        registration_number: registration.registration_number,
        action: "account_created",
        metadata: {
          source: requestId
            ? "school_staff_request_approval"
            : "superadmin_manual_create",
          course_id: courseId,
          school_id: school.id,
          possible_duplicate_override: Boolean(input.possible_duplicate_override),
          request_id: requestId,
        },
      });
    if (auditError) {
      return rollbackCreatedUser(
        `The account could not be audited, so the new account was removed: ${auditError.message}`,
      );
    }

    if (requestId) {
      const { data: approvedRequest, error: approvalError } = await service
        .from("academy_student_requests")
        .update({
          status: "approved",
          student_id: createdUser.id,
          reviewed_by: userResult.user.id,
          reviewed_at: new Date().toISOString(),
          review_note: null,
        })
        .eq("id", requestId)
        .eq("status", "processing")
        .select("id")
        .maybeSingle();
      if (approvalError || !approvedRequest)
        return rollbackCreatedUser(
          `Approval could not be finalized, so the new account was removed: ${approvalError?.message ?? "The request is no longer processing."}`,
        );
    }

    return json({
      created: true,
      user_id: createdUser.id,
      display_name: displayName,
      email,
      registration_number: registration.registration_number,
      school: school.name,
      course_id: courseId,
    });
  }

  if (action !== "update" && action !== "delete")
    return json({ error: "action must be update or delete" }, 400);
  if (typeof target !== "string" || !UUID_PATTERN.test(target))
    return json({ error: "A valid target_user_id is required." }, 400);

  // Lockout protection. An administrator who removes the owner, or themselves,
  // leaves nobody able to administer the Academy or undo the deletion.
  if (target === primaryAdminId)
    return json(
      { error: "The account owner cannot be edited or deleted from here." },
      403,
    );
  if (target === userResult.user.id)
    return json({ error: "You cannot delete or edit your own account." }, 403);

  // Capture who is about to disappear, and why, before they do.
  const { data: targetProfile } = await service
    .from("academy_profiles")
    .select("id, display_name, role, registration_code_id")
    .eq("id", target)
    .maybeSingle();
  const { data: targetAuth } = await service.auth.admin.getUserById(target);

  if (!targetProfile && !targetAuth?.user)
    return json({ error: "That account no longer exists." }, 404);

  if (action === "delete") {
    const reason = String(input.reason ?? "").trim();
    if (!reason)
      return json(
        { error: "A reason is required before deleting an account." },
        400,
      );
    const markStorage = await markDeletionStage(service, target, "storage_pending");
    if (markStorage.error)
      return json({ error: "The deletion request could not be started safely." }, 500);

    const storageResult = await deleteOwnedStorage(service, target);
    if (storageResult.error) {
      const stateResult = await markDeletionResult(
        service, target, "failed", "storage_failed", storageResult.error,
      );
      if (stateResult.error)
        return json({ error: "Deletion failed and the failure state could not be recorded." }, 500);
      return json(
        { error: "The account could not be deleted because owned storage could not be removed." },
        500,
      );
    }

    const markDatabase = await markDeletionStage(service, target, "database_pending");
    if (markDatabase.error)
      return json({ error: "The database deletion stage could not be started." }, 500);

    const { error: cleanupError } = await service.rpc(
      "academy_delete_account_data",
      { p_target_user_id: target },
    );
    if (cleanupError) {
      const stateResult = await markDeletionResult(
        service, target, "failed", "database_failed", "Database cleanup failed.",
      );
      if (stateResult.error)
        return json({ error: "Database cleanup failed and the recovery state could not be recorded." }, 500);
      return json(
        { error: "The account data could not be fully deleted." },
        500,
      );
    }

    const markAuth = await markDeletionStage(service, target, "auth_pending");
    if (markAuth.error)
      return json({ error: "The authentication deletion stage could not be started." }, 500);

    const { error: deleteError } = await service.auth.admin.deleteUser(target);
    if (deleteError) {
      const stateResult = await markDeletionResult(
        service,
        target,
        "failed",
        "auth_failed",
        "Authentication identity deletion failed.",
      );
      if (stateResult.error)
        return json({ error: "Authentication deletion failed and the recovery state could not be recorded." }, 500);
      return json(
        { error: "The account could not be fully deleted." },
        500,
      );
    }

    const completion = await markDeletionResult(
      service,
      target,
      "completed",
      "completed",
      null,
    );
    if (completion.error)
      return json({ error: "The account was deleted, but its completion state could not be recorded." }, 500);
    return json({ deleted: true, user_id: target });
  }

  // update
  const patch: Record<string, unknown> = {};
  if (typeof input.display_name === "string") {
    const name = input.display_name.trim();
    if (!name || name.length > 120)
      return json({ error: "A name between 1 and 120 characters is required." }, 400);
    patch.display_name = name;
  }
  if (input.role !== undefined) {
    if (input.role !== "student" && input.role !== "teacher")
      return json({ error: "A role must be student or teacher." }, 400);
    patch.role = input.role;
  }
  for (const key of ["school_id", "state", "city", "student_level"] as const) {
    if (input[key] !== undefined) {
      const value = input[key];
      patch[key] =
        value === null || value === "" ? null : String(value).trim();
    }
  }

  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (email) {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return json({ error: "That email address is not valid." }, 400);
    if (targetAuth?.user?.email?.toLowerCase() === email)
      patch.email_confirm = true;
    else patch.email = email;
  }
  if (input.temp_password !== undefined) {
    const password = String(input.temp_password);
    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    )
      return json(
        { error: "The temporary password must have at least 8 characters, including uppercase, lowercase, a number, and a symbol." },
        400,
      );
    patch.password = password;
  }

  const { error: authError } = await service.auth.admin.updateUserById(target, patch);
  if (authError)
    return json({ error: `The account could not be updated: ${authError.message}` }, 500);

  // auth.users holds the login identity, but the Academy reads display_name and
  // the location fields from academy_profiles, and nothing syncs them: the only
  // auth.users triggers cover email and signup claiming. Writing to auth alone
  // left the edit looking successful and then reverting on the next read, so
  // persist the same values to the profile.
  //
  // `role` is deliberately not persisted here. It drives authorisation, and the
  // single-admin and role RPC migrations own how a role may change.
  const profilePatch: Record<string, unknown> = {};
  if (typeof patch.display_name === "string")
    profilePatch.display_name = patch.display_name;
  for (const key of ["school_id", "state", "city", "student_level"] as const) {
    if (key in patch) profilePatch[key] = patch[key];
  }

  if (Object.keys(profilePatch).length > 0) {
    const { error: profileError } = await service
      .from("academy_profiles")
      .update({ ...profilePatch, updated_at: new Date().toISOString() })
      .eq("id", target);
    if (profileError)
      return json(
        { error: `The Academy profile could not be updated: ${profileError.message}` },
        500,
      );
  }

  await service.from("academy_registration_audit").insert({
    actor_id: userResult.user.id,
    student_id: target,
    registration_number: null,
    action: "account_updated",
    metadata: { changed: Object.keys(patch), reason: input.reason ?? null },
  });

  return json({ updated: true, user_id: target });
});
