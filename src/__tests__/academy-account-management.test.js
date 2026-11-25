import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fn = readFileSync(
  "supabase/functions/academy-admin-manage-user/index.ts",
  "utf8",
);
const manualStudentUi = readFileSync(
  "src/pages/AcademyAdminStudents.jsx",
  "utf8",
);
const signupRequestsUi = readFileSync(
  "src/components/academy/AcademyStudentSignupRequests.jsx",
  "utf8",
);
const manualStudentClient = readFileSync("src/lib/academy.js", "utf8");
const primaryAdmin = readFileSync(
  "supabase/migrations/20261417000000_academy_school_scoped_admins.sql",
  "utf8",
);
const deletionAttribution = readFileSync(
  "supabase/migrations/20261402000000_academy_account_deletion_attribution.sql",
  "utf8",
);
const userDeletionReferences = readFileSync(
  "supabase/migrations/20261432000000_academy_user_deletion_references.sql",
  "utf8",
);
const teacherAssignmentDeletion = readFileSync(
  "supabase/migrations/20261444000000_academy_teacher_assignment_deletion.sql",
  "utf8",
);
const emailSql = readFileSync(
  "supabase/migrations/20261203000000_academy_profile_email.sql",
  "utf8",
);
const rls = readFileSync(
  "supabase/migrations/20261209000000_profile_email_rls.sql",
  "utf8",
);
const forgot = readFileSync("src/pages/AcademyForgotPassword.jsx", "utf8");
const reset = readFileSync("src/pages/AcademyResetPassword.jsx", "utf8");
const profile = readFileSync("src/pages/AcademyAdminStudentProfile.jsx", "utf8");
const signup = readFileSync("src/lib/registration.js", "utf8");
const passwordPolicy = readFileSync("src/lib/password.js", "utf8");

describe("one account per email address", () => {
  it("is enforced by a unique index, not by whichever code checked first", () => {
    expect(emailSql).toMatch(
      /create unique index if not exists academy_profiles_email_key\s*on public\.academy_profiles \(lower\(email\)\)\s*where email is not null/,
    );
  });

  it("treats a case difference as the same address", () => {
    expect(emailSql).toMatch(/\(lower\(email\)\)/);
  });

  it("stores the address on signup, or the index would reject the second student", () => {
    expect(emailSql.replace(/\s+/g, " ")).toContain(
      "insert into public.academy_profiles ( id, display_name, role, school_id, state, city, registration_code_id, email )",
    );
    expect(emailSql).toMatch(/lower\(new\.email\)/);
  });

  it("keeps the address current when it changes", () => {
    expect(emailSql).toMatch(
      /create trigger academy_auth_user_email\s*after insert or update of email on auth\.users/,
    );
  });

  it("frees the address again once the account is deleted", () => {
    // The profile row goes with the auth user, so nothing holds the address.
    expect(fn).toMatch(/auth\.admin\.deleteUser\(target\)/);
  });

  it("preserves authored content while clearing references that would block deletion", () => {
    const attributionFields = [
      ["academy_assignments", "created_by"],
      ["academy_classes", "created_by"],
      ["academy_schedules", "created_by"],
      ["academy_materials", "created_by"],
      ["academy_student_badges", "awarded_by"],
      ["academy_live_rooms", "created_by"],
      ["academy_submission_results", "reviewed_by"],
      ["academy_exam_questions", "created_by"],
      ["academy_exams", "created_by"],
    ];

    for (const [table, column] of attributionFields) {
      expect(deletionAttribution).toMatch(
        new RegExp(
          `alter table public\\.${table}[\\s\\S]*?add constraint ${table}_${column}_fkey[\\s\\S]*?foreign key \\(${column}\\) references auth\\.users\\(id\\) on delete set null`,
        ),
      );
    }
  });

  it("clears all known restrictive account-attribution references on deletion", () => {
    const attributionFields = [
      ["academy_graders", "appointed_by"],
      ["academy_school_admins", "created_by"],
      ["academy_exam_questions", "created_by"],
      ["academy_exams", "created_by"],
    ];

    for (const [table, column] of attributionFields) {
      expect(userDeletionReferences).toMatch(
        new RegExp(
          `alter table public\\.${table}[\\s\\S]*?alter column ${column} drop not null[\\s\\S]*?add constraint ${table}_${column}_fkey[\\s\\S]*?foreign key \\(${column}\\) references auth\\.users\\(id\\) on delete set null`,
        ),
      );
    }
  });

  it("preserves teacher-school assignments if their assigning admin is deleted", () => {
    expect(teacherAssignmentDeletion).toMatch(
      /alter table public\.academy_teacher_schools[\s\S]*?alter column assigned_by drop not null[\s\S]*?foreign key \(assigned_by\) references auth\.users\(id\) on delete set null/,
    );
  });

  it("still tells a signing up student an account may exist, without confirming it", () => {
    expect(signup).toMatch(/may already exist/);
  });
});

describe("students cannot harvest other students' addresses", () => {
  it("limits the email column to staff and the owner", () => {
    expect(rls).toMatch(
      /for select to authenticated\s*using \(public\.academy_is_teacher\(\) or id = auth\.uid\(\)\)/,
    );
  });
});

describe("only an administrator can manage accounts", () => {
  it("verifies with the caller's own token, not the request body", () => {
    expect(fn).toMatch(/callerClient\.rpc\("academy_is_admin"\)/);
    expect(fn).toMatch(
      /else if \(!isAdmin\)[\s\S]*?Only the primary administrator can manage accounts/,
    );
  });

  it("needs the service role, so the key never reaches the browser", () => {
    expect(fn).toMatch(/Deno\.env\.get\("SUPABASE_SERVICE_ROLE_KEY"\)/);
  });
});

describe("manual student accounts are superadmin-only", () => {
  const createStudent = fn.slice(
    fn.indexOf('if (action === "create_student")'),
    fn.indexOf('if (action !== "update" && action !== "delete")'),
  );

  it("limits the caller check to the pinned primary administrator", () => {
    expect(primaryAdmin).toMatch(
      /create or replace function public\.academy_is_admin\(\)[\s\S]*?auth\.uid\(\) = public\.academy_primary_admin_id\(\)/,
    );
    expect(fn).toMatch(/callerClient\.rpc\("academy_is_admin"\)/);
  });

  it("creates a confirmed student only for a valid active school", () => {
    expect(createStudent).toMatch(/\.eq\("is_active", true\)/);
    expect(createStudent).toMatch(/email_confirm: true/);
    expect(createStudent).toMatch(/school_code: school\.code/);
    expect(createStudent).toMatch(/display_name: displayName/);
  });

  it("checks an optional course before assigning it", () => {
    expect(createStudent).toMatch(/\.from\("academy_courses"\)[\s\S]*?\.eq\("is_active", true\)/);
    expect(createStudent).toMatch(/academy_assign_student_course/);
  });

  it("verifies and audits the assigned registration number without storing the password", () => {
    expect(createStudent).toMatch(/registration_number: registration\.registration_number/);
    expect(createStudent).toMatch(/action: "account_created"/);
    const audit = createStudent.slice(createStudent.indexOf('.from("academy_registration_audit")'));
    expect(audit).not.toMatch(/temp_password|password/);
  });

  it("shows the form only to admins and clears its password after success", () => {
    expect(manualStudentUi).toMatch(/\{isAdmin && showCreateForm && \(/);
    expect(manualStudentUi).toMatch(/password: "",\s*confirmPassword: ""/);
    expect(manualStudentClient).toMatch(/action: "create_student"/);
    expect(manualStudentUi).toMatch(/Share the temporary password securely/);
  });
});

describe("school-submitted student requests use school-scoped staff review", () => {
  const requestReview = fn.slice(
    fn.indexOf('if (action === "list_student_requests")'),
    fn.indexOf('// Lets an administrator see'),
  );

  it("allows only the primary admin or school-assigned staff to review requests", () => {
    expect(fn).toMatch(
      /signupActions\.includes\(action \?\? ""\)[\s\S]*?userResult\.user\.id !== primaryAdminId/,
    );
    expect(fn).toMatch(/if \(!isTeacher && !isSchoolAdmin\)/);
    expect(fn).toMatch(/A school assignment is required to review student signups/);
    expect(fn).toMatch(/query = query\.eq\("school_id", assignedSignupSchoolId\)/);
    expect(fn).toMatch(/pendingRequest\.school_id !== assignedSignupSchoolId/);
  });

  it("claims a pending request before creating an account and records approval", () => {
    expect(requestReview).toMatch(/\.update\(\{ status: "processing" \}\)[\s\S]*?\.eq\("status", "pending"\)/);
    expect(fn).toMatch(/status: "approved"[\s\S]*?student_id: createdUser\.id/);
    expect(fn).toMatch(/reviewed_by: userResult\.user\.id/);
    expect(fn).toMatch(/status: "rejected"[\s\S]*?review_note: reviewNote \|\| null/);
  });

  it("returns a failed approval to pending or reports cleanup failure explicitly", () => {
    expect(fn).toMatch(/status: "pending"[\s\S]*?\.eq\("status", "processing"\)/);
    expect(fn).toMatch(/request could not be returned to the review queue/);
    expect(fn).toMatch(/Automatic account cleanup also failed/);
  });

  it("does not store or return the temporary password", () => {
    const approval = fn.slice(
      fn.indexOf('if (action === "approve_student_request")'),
      fn.indexOf('// Lets an administrator see'),
    );
    expect(approval).toMatch(/input\.temp_password = password/);
    expect(approval).not.toMatch(/\.from\("academy_student_requests"\)[\s\S]{0,500}password/);
    expect(approval).not.toMatch(/return json\(\{[^}]*\btemp_password\s*:/);
  });

  it("provides a shared queue for admin, school-admin, and assigned-teacher workspaces", () => {
    expect(manualStudentUi).toMatch(/<AcademyStudentSignupRequests/);
    expect(signupRequestsUi).toMatch(/adminGetAcademyStudentRequests/);
    expect(signupRequestsUi).toMatch(/Approve and create account/);
    expect(signupRequestsUi).toMatch(/Reject request/);
    expect(signupRequestsUi).toMatch(/autoComplete="new-password"/);
    expect(manualStudentClient).toMatch(/academy_request_school_student/);
    expect(manualStudentClient).toMatch(/approve_student_request/);
  });
});

describe("account management cannot lock the Academy out", () => {
  it("pins the owner by id rather than comparing an address", () => {
    // The migration resolves the requested address once; the edge function
    // obtains that pinned id from the database before protecting the account.
    expect(fn).toMatch(/service\.rpc\(\s*"academy_primary_admin_id"/);
    expect(fn).toMatch(/if \(target === primaryAdminId\)/);
  });

  it("refuses an administrator editing or deleting themselves", () => {
    expect(fn).toMatch(
      /if \(target === userResult\.user\.id\)\s*return json\(\{ error: "You cannot delete or edit your own account\." \}, 403\)/,
    );
  });

  it("does not rely on administrator rows to protect the owner", () => {
    expect(fn).toMatch(/Primary administrator identity could not be verified/);
    expect(fn).not.toMatch(/That is the last removable administrator/);
  });

  it("requires a reason before deleting and records deletion through the server state", () => {
    expect(fn).toMatch(
      /if \(!reason\)\s*return json\(\s*\{ error: "A reason is required before deleting an account\." \}/,
    );
    expect(fn).toMatch(/academy_mark_account_deletion_in_progress/);
    expect(fn).toMatch(/academy_mark_account_deletion_result/);
    expect(fn).toMatch(/action: "account_updated"/);
  });

  it("checks the target still exists before acting", () => {
    expect(fn).toMatch(/That account no longer exists/);
  });

  it("persists the edit to the Academy profile, not only to the login record", () => {
    // auth.users is where the login lives, but every Academy screen reads
    // display_name from academy_profiles, and the only auth.users triggers
    // cover email and signup claiming. Writing to auth alone reported success
    // and then repainted the old name.
    expect(fn).toMatch(
      /from\("academy_profiles"\)[\s\S]{0,120}\.update\(\{/,
    );
    expect(fn).toMatch(/profilePatch\.display_name = patch\.display_name/);
    expect(fn).toMatch(
      /for \(const key of \["school_id", "state", "city", "student_level"\] as const\) \{\s*if \(key in patch\) profilePatch\[key\] = patch\[key\];/,
    );
    // A failed profile write must not look like a successful edit.
    expect(fn).toMatch(/The Academy profile could not be updated/);
  });

  it("does not change a role through this generic edit path", () => {
    // Role drives authorisation. The single-admin and role RPC migrations own
    // how it may change, so persisting it here would bypass them.
    const profilePatch = fn.slice(
      fn.indexOf("const profilePatch"),
      fn.indexOf("const profilePatch") + 600,
    );
    expect(profilePatch).not.toMatch(/profilePatch\.role/);
  });
});

describe("the forgot password flow helps someone who is actually stuck", () => {
  it("does not reveal whether an address is registered", () => {
    expect(forgot.replace(/\s+/g, " ")).toMatch(
      /If that address has an Academy account/,
    );
    expect(forgot).not.toMatch(/no account|does not exist|not registered/);
  });

  it("rate limits the send button", () => {
    expect(forgot).toMatch(/const RESEND_SECONDS = 45/);
    expect(forgot).toMatch(/disabled=\{\s*submitting\s*\|\|\s*cooldown > 0\s*\|\|/);
  });

  it("validates the address before calling the server", () => {
    expect(forgot).toMatch(/Enter a valid email address/);
  });

  it("tells a locked out student an administrator can fix it", () => {
    // Now a shared component, so check it is used and that the component
    // actually offers the two things an administrator can do.
    expect(forgot).toMatch(/<ContactAdmin context="resetting my password"/);
    const contact = readFileSync(
      "src/components/academy/ContactAdmin.jsx",
      "utf8",
    );
    const flat = contact.replace(/\s+/g, " ");
    expect(flat).toMatch(/correct a wrong email address/);
    expect(flat).toMatch(/reset your access/);
  });
});

describe("an expired reset link is not a dead end", () => {
  it("detects that the recovery session is missing", () => {
    expect(reset).toMatch(/const hasRecoverySession = Boolean\(user\)/);
  });

  it("offers a new link instead of a form that cannot work", () => {
    expect(reset).toMatch(/This link is no longer valid/);
    expect(reset).toMatch(/to="\/academy\/forgot-password"/);
  });

  it("waits for auth state before deciding the link is dead", () => {
    expect(reset).toMatch(/if \(!loading && !hasRecoverySession\)/);
  });

  it("rejects the passwords that actually cause lockouts", () => {
    // The rule itself now lives in one place so signup and reset cannot drift.
    // This test asserts the reset page still consults it, rather than
    // re-stating the wording and breaking whenever the copy improves.
    expect(reset).toMatch(/getAcademyPasswordProblems\(password\)/);
    expect(reset).toMatch(/Passwords do not match/);
    expect(reset).toMatch(/cannot start or end with a space/);
    expect(passwordPolicy).toMatch(
      /ACADEMY_PASSWORD_MIN_LENGTH = 8[\s\S]*At least \$\{ACADEMY_PASSWORD_MIN_LENGTH\} characters/,
    );
    expect(passwordPolicy).toMatch(/An uppercase letter/);
    expect(passwordPolicy).toMatch(/A lowercase letter/);
    expect(passwordPolicy).toMatch(/A number/);
    expect(passwordPolicy).toMatch(/A symbol/);
  });

  it("explains a failure as an expired link rather than a bare error", () => {
    expect(reset).toMatch(/expired or has already been used/);
  });
});

describe("the admin can edit or delete from the student page", () => {
  it("has both actions", () => {
    expect(profile).toMatch(/Edit account/);
    expect(profile).toMatch(/Delete account/);
  });

  it("warns that deletion frees the address so the student can re-register", () => {
    const flat = profile.replace(/\s+/g, " ");
    expect(flat).toMatch(/freed so they can register again/);
    expect(flat).toMatch(/cannot be undone/);
  });

  it("requires a reason before the delete button enables", () => {
    expect(profile).toMatch(/disabled=\{busy \|\| !reason\.trim\(\)\}/);
  });

  it("returns to the student list after deletion instead of reloading the deleted profile", () => {
    const deleteFlow = profile.match(
      /const result = await adminDeleteAcademyUser[\s\S]*?<\/button>/,
    )?.[0];
    expect(deleteFlow).toMatch(/navigate\("\/academy\/admin\/students"/);
    expect(deleteFlow).toMatch(/Account deleted\. The address can be registered again\./);
    expect(deleteFlow).not.toMatch(/getAcademyStudentProfile/);
    expect(manualStudentUi).toMatch(/location\.state\?\.message/);
  });

  it("leaves the email field blank to mean keep the current address", () => {
    expect(profile).toMatch(/Leave empty to keep the current address/);
  });
});
