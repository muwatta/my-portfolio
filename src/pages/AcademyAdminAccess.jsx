import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  adminCreateAcademyStaff,
  adminUpdateAcademyUser,
  getAcademyAdminAccess,
  setAcademyGrader,
  setAcademySchoolAdmin,
  setAcademyTeacherSignupSchool,
  setAcademyUserRole,
} from "../lib/academy";
import { getAcademyPasswordProblems } from "../lib/password";
import { friendlyError } from "../lib/utils";
import { useAcademyAuth } from "../hooks/useAcademyAuth";
import { useAutoRefresh } from "../hooks/useAutoRefresh";
import { Skeleton } from "../components/ui/Skeleton";

export default function AcademyAdminAccess({ settingsPage = false }) {
  const { user, isAdmin } = useAcademyAuth();
  const [data, setData] = useState({
    profiles: [],
    graders: [],
    schoolAdmins: [],
    teacherSchools: [],
    staffAccounts: [],
    schools: [],
  });
  const [state, setState] = useState("loading");
  const [message, setMessage] = useState("");
  const [staffName, setStaffName] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffPasswordConfirm, setStaffPasswordConfirm] = useState("");
  const [creatingStaff, setCreatingStaff] = useState(false);
  const [accountTarget, setAccountTarget] = useState(null);
  const [accountName, setAccountName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [accountPasswordConfirm, setAccountPasswordConfirm] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);

  const load = useCallback(async (background = false) => {
    const result = await getAcademyAdminAccess();
    if (background && result.error) return;
    setData(
      result.data ?? {
        profiles: [],
        graders: [],
        schoolAdmins: [],
        teacherSchools: [],
        staffAccounts: [],
        schools: [],
      },
    );
    setState(result.error ? "error" : "ready");
  }, []);

  // Poll while visible; returning from a brief app switch should not reload it.
  useAutoRefresh(load);

  async function changeSchoolAdmin(userId, schoolId) {
    const { error } = await setAcademySchoolAdmin(userId, schoolId);
    setMessage(
      friendlyError(error, schoolId ? "School administrator assigned." : "School administrator access removed."),
    );
    if (!error) await load();
  }

  async function changeTeacherSchool(userId, schoolId) {
    const { error } = await setAcademyTeacherSignupSchool(userId, schoolId);
    setMessage(
      friendlyError(
        error,
        schoolId
          ? "Teacher signup review school assigned."
          : "Teacher signup review access removed.",
      ),
    );
    if (!error) await load();
  }

  async function changeGrader(userId, enabled) {
    const { error } = await setAcademyGrader(userId, enabled);
    setMessage(friendlyError(error, enabled ? "Grader appointed." : "Grader access removed."));
    if (!error) await load();
  }

  async function changeRole(userId, role) {
    const { error } = await setAcademyUserRole(userId, role);
    setMessage(friendlyError(error, "Role updated."));
    if (!error) await load();
  }

  async function createStaff(event) {
    event.preventDefault();
    setMessage("");
    if (staffPassword !== staffPasswordConfirm) {
      setMessage("The temporary passwords do not match.");
      return;
    }
    const passwordProblems = getAcademyPasswordProblems(staffPassword);
    if (passwordProblems.length) {
      setMessage(`The password needs ${passwordProblems.join(", ").toLowerCase()}.`);
      return;
    }
    setCreatingStaff(true);
    let result;
    try {
      result = await adminCreateAcademyStaff({
        displayName: staffName,
        password: staffPassword,
      });
    } catch (error) {
      setMessage(friendlyError(error, "The staff account could not be created."));
      return;
    } finally {
      setCreatingStaff(false);
    }
    if (result.error) {
      setMessage(friendlyError(result.error, "The staff account could not be created."));
      return;
    }
    setMessage(
      `${result.data.display_name} was added. Staff ID: ${result.data.staff_number}. Share the ID and temporary password securely; the password is not shown again.`,
    );
    setStaffName("");
    setStaffPassword("");
    setStaffPasswordConfirm("");
    await load();
  }

  async function saveAccountChanges(event) {
    event.preventDefault();
    setMessage("");
    const passwordProblems = accountPassword
      ? getAcademyPasswordProblems(accountPassword)
      : [];
    const newDisplayName = accountName.trim();
    if (accountPassword !== accountPasswordConfirm) {
      setMessage("The new passwords do not match.");
      return;
    }
    if (passwordProblems.length) {
      setMessage(
        `The temporary password needs ${passwordProblems.join(", ").toLowerCase()}.`,
      );
      return;
    }
    setSavingAccount(true);
    let result;
    try {
      result = await adminUpdateAcademyUser(accountTarget.id, {
        ...(newDisplayName && newDisplayName !== (accountTarget.display_name ?? "")
          ? { display_name: newDisplayName }
          : {}),
        ...(accountEmail.trim() ? { email: accountEmail.trim() } : {}),
        ...(accountPassword ? { temp_password: accountPassword } : {}),
      });
    } catch (error) {
      setMessage(friendlyError(error, "The account could not be updated."));
      return;
    } finally {
      setSavingAccount(false);
    }
    if (result.error) {
      setMessage(friendlyError(result.error, "The account could not be updated."));
      return;
    }
    setMessage("Account access updated.");
    setAccountTarget(null);
    setAccountName("");
    setAccountEmail("");
    setAccountPassword("");
    setAccountPasswordConfirm("");
    await load();
  }

  const graderIds = new Set(data.graders.map((grader) => grader.user_id));
  const staffNumberByUser = new Map(
    data.staffAccounts.map((staff) => [staff.user_id, staff.staff_number]),
  );
  const schoolByAdmin = new Map(
    data.schoolAdmins.map((admin) => [admin.user_id, admin.school_id]),
  );
  const schoolByTeacher = new Map(
    data.teacherSchools.map((teacher) => [teacher.user_id, teacher.school_id]),
  );

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-600 dark:text-cyan-300">
          {settingsPage ? "Superadmin settings" : "Administrator controls"}
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          {settingsPage ? "Academy settings" : "Access and roles"}
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600 dark:text-slate-300">
          Manage Academy roles, grading privileges, and school-scoped access.
          School viewers see and support students at one assigned school;
          assigned teachers can review student signup requests for one school;
          grading editors can review and publish submissions across schools.
          Only you can change these permissions or access the all-school dashboard.
        </p>
      </header>
      {message && (
        <p
          role="status"
          className="rounded-lg bg-cyan-50 p-3 text-sm text-cyan-900"
        >
          {message}
        </p>
      )}
      {isAdmin && (
        <section className="rounded-2xl border border-cyan-200 bg-white p-4 shadow-sm dark:border-cyan-900 dark:bg-slate-900 sm:p-6">
          <div className="max-w-2xl">
            <h2 className="text-lg font-bold">Add a staff member</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Create a teacher account without email. The Academy generates a unique staff ID; you can add an email or reset the password later.
            </p>
            <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={createStaff}>
              <label className="label sm:col-span-2">
                Full name
                <input
                  className="field mt-1"
                  autoComplete="name"
                  maxLength={120}
                  value={staffName}
                  onChange={(event) => setStaffName(event.target.value)}
                  required
                />
              </label>
              <label className="label">
                Temporary password
                <input
                  className="field mt-1"
                  type="password"
                  autoComplete="new-password"
                  value={staffPassword}
                  onChange={(event) => setStaffPassword(event.target.value)}
                  required
                />
              </label>
              <label className="label">
                Confirm temporary password
                <input
                  className="field mt-1"
                  type="password"
                  autoComplete="new-password"
                  value={staffPasswordConfirm}
                  onChange={(event) => setStaffPasswordConfirm(event.target.value)}
                  required
                />
              </label>
              <div className="sm:col-span-2">
                <button className="button-primary" type="submit" disabled={creatingStaff}>
                  {creatingStaff ? "Creating account..." : "Create staff account"}
                </button>
              </div>
            </form>
          </div>
        </section>
      )}
      {accountTarget && (
        <form
          className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/20 sm:p-6"
          onSubmit={saveAccountChanges}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-bold">Update {accountTarget.display_name || "account"} access</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Passwords cannot be recovered. Set a new temporary password and share it privately.
              </p>
            </div>
            <button
              type="button"
              className="button-secondary"
              onClick={() => setAccountTarget(null)}
            >
              Cancel
            </button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="label">
              Full name
              <input
                className="field mt-1"
                maxLength={120}
                value={accountName}
                onChange={(event) => setAccountName(event.target.value)}
              />
            </label>
            <label className="label">
              Email (optional)
              <input
                className="field mt-1"
                type="email"
                autoComplete="email"
                value={accountEmail}
                onChange={(event) => setAccountEmail(event.target.value)}
              />
            </label>
            <label className="label">
              New temporary password (optional)
              <input
                className="field mt-1"
                type="password"
                autoComplete="new-password"
                value={accountPassword}
                onChange={(event) => {
                  setAccountPassword(event.target.value);
                  if (!event.target.value) setAccountPasswordConfirm("");
                }}
              />
            </label>
            <label className="label">
              Confirm new password
              <input
                className="field mt-1"
                type="password"
                autoComplete="new-password"
                value={accountPasswordConfirm}
                onChange={(event) => setAccountPasswordConfirm(event.target.value)}
                disabled={!accountPassword}
                required={Boolean(accountPassword)}
              />
            </label>
          </div>
          <button
            className="button-primary mt-4"
            type="submit"
            disabled={
              savingAccount ||
              (!accountEmail.trim() && !accountPassword) ||
              accountName.trim() !== (accountTarget.display_name ?? "")
            }
          >
            {savingAccount ? "Updating..." : "Save account access"}
          </button>
        </form>
      )}
      {state === "loading" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-3"
          aria-hidden="true"
        >
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <Skeleton className="h-10 w-10 shrink-0" rounded="rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-1/3" rounded="rounded-full" />
                <Skeleton className="h-3 w-1/4" rounded="rounded-full" />
              </div>
              <Skeleton className="h-8 w-24 shrink-0" />
            </div>
          ))}
        </motion.div>
      )}
      {state === "error" && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          Access records could not be loaded.
        </p>
      )}
      {state === "ready" && (
        <>
        <div className="space-y-3 md:hidden">
          {data.profiles.map((profile) => {
            const isPrimaryAdmin = isAdmin && profile.id === user?.id;
            const name =
              profile.display_name ||
              (isPrimaryAdmin ? "Abdullahi Musliudeen" : "Unnamed user");
            return (
              <article
                key={profile.id}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="break-words font-semibold">{name}</h2>
                    {profile.email && (
                      <p className="mt-1 break-all text-sm text-slate-500">
                        {profile.email}
                      </p>
                    )}
                    {staffNumberByUser.has(profile.id) && (
                      <p className="mt-1 text-sm font-semibold text-cyan-700 dark:text-cyan-300">
                        Staff ID: {staffNumberByUser.get(profile.id)}
                      </p>
                    )}
                  </div>
                  {isPrimaryAdmin && (
                    <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-xs font-semibold text-cyan-900 dark:bg-cyan-900/60 dark:text-cyan-100">
                      Superadmin
                    </span>
                  )}
                </div>
                <label className="label mt-4 block">
                  Academy role
                  <select
                    className="field mt-1"
                    value={profile.role}
                    disabled={isPrimaryAdmin}
                    onChange={(event) =>
                      changeRole(profile.id, event.target.value)
                    }
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                  </select>
                </label>
                {!isPrimaryAdmin && (
                  <button
                    type="button"
                    className="button-secondary mt-4 w-full"
                    onClick={() => {
                      setAccountTarget(profile);
                      setAccountName(profile.display_name ?? "");
                      setAccountEmail(profile.email ?? "");
                      setAccountPassword("");
                      setAccountPasswordConfirm("");
                    }}
                  >
                    Edit email / reset password
                  </button>
                )}
                <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
                  <input
                    className="h-5 w-5 shrink-0"
                    type="checkbox"
                    checked={isPrimaryAdmin || graderIds.has(profile.id)}
                    disabled={isPrimaryAdmin}
                    aria-label={`Appoint ${name} as a grading editor`}
                    onChange={(event) =>
                      changeGrader(profile.id, event.target.checked)
                    }
                  />
                  <span>
                    {isPrimaryAdmin
                      ? "Superadmin can grade"
                      : graderIds.has(profile.id)
                        ? "Appointed grading editor"
                        : "Appoint as grading editor"}
                  </span>
                </label>
                <label className="label mt-4 block">
                  School viewer access
                  <select
                    className="field mt-1"
                    value={schoolByAdmin.get(profile.id) || ""}
                    aria-label={`School viewer access for ${name}`}
                    disabled={isPrimaryAdmin}
                    onChange={(event) =>
                      changeSchoolAdmin(profile.id, event.target.value)
                    }
                  >
                    <option value="">
                      {isPrimaryAdmin
                        ? "Primary superadmin"
                        : "No school viewer access"}
                    </option>
                    {data.schools.map((school) => (
                      <option
                        key={school.id}
                        value={school.id}
                        disabled={!school.is_active}
                      >
                        {school.name} · {school.city}, {school.state}
                        {!school.is_active ? " (inactive)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                {profile.role === "teacher" && (
                  <label className="label mt-4 block">
                    Student signup review school
                    <select
                      className="field mt-1"
                      value={schoolByTeacher.get(profile.id) || ""}
                      aria-label={`Student signup review school for ${name}`}
                      disabled={isPrimaryAdmin}
                      onChange={(event) =>
                        changeTeacherSchool(profile.id, event.target.value)
                      }
                    >
                      <option value="">No signup review access</option>
                      {data.schools.map((school) => (
                        <option
                          key={school.id}
                          value={school.id}
                          disabled={!school.is_active}
                        >
                          {school.name} · {school.city}, {school.state}
                          {!school.is_active ? " (inactive)" : ""}
                        </option>
                      ))}
                    </select>
                    <span className="mt-1 block text-xs text-slate-500">
                      Teachers can review signup requests for this school only.
                    </span>
                  </label>
                )}
                {profile.role === "student" && !isPrimaryAdmin && (
                  <Link
                    className="button-secondary mt-4 inline-flex min-h-11 items-center justify-center"
                    to={`/academy/admin/students/${profile.id}`}
                  >
                    Manage account
                  </Link>
                )}
              </article>
            );
          })}
          {!data.profiles.length && (
            <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
              No Academy accounts to manage.
            </p>
          )}
        </div>
        <div className="hidden overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 md:block">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="px-5 py-4">Name</th>
                <th className="px-5 py-4">Academy role</th>
                <th className="px-5 py-4">Grading editor</th>
                <th className="px-5 py-4">School viewer</th>
                <th className="px-5 py-4">Signup review school</th>
                <th className="px-5 py-4">Account</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.profiles.map((profile) => {
                const isPrimaryAdmin = isAdmin && profile.id === user?.id;
                return (
                  <tr key={profile.id}>
                    <td className="px-5 py-4 font-semibold">
                      <div>
                        {profile.display_name ||
                          (isPrimaryAdmin
                            ? "Abdullahi Musliudeen"
                            : "Unnamed user")}
                      </div>
                      {profile.email && (
                        <div className="mt-1 break-all text-xs font-normal text-slate-500">
                          {profile.email}
                        </div>
                      )}
                      {staffNumberByUser.has(profile.id) && (
                        <div className="mt-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                          Staff ID: {staffNumberByUser.get(profile.id)}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <select
                        className="field"
                        value={profile.role}
                        disabled={isPrimaryAdmin}
                        onChange={(event) =>
                          changeRole(profile.id, event.target.value)
                        }
                      >
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                      </select>
                      {isPrimaryAdmin && (
                        <span className="ml-2 text-xs text-slate-500">
                          Superadmin
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <input
                        type="checkbox"
                        checked={isPrimaryAdmin || graderIds.has(profile.id)}
                        disabled={isPrimaryAdmin}
                        aria-label={`Appoint ${profile.display_name || (isPrimaryAdmin ? "the superadmin" : "this user")} as a grading editor`}
                        onChange={(event) => changeGrader(profile.id, event.target.checked)}
                      />
                      <span className="ml-2">
                        {isPrimaryAdmin
                          ? "Superadmin"
                          : graderIds.has(profile.id)
                            ? "Appointed grader"
                            : "Appoint grading editor"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <select
                        className="field min-w-48"
                        value={schoolByAdmin.get(profile.id) || ""}
                        aria-label={`School viewer access for ${profile.display_name || (isPrimaryAdmin ? "the superadmin" : "this user")}`}
                        disabled={isPrimaryAdmin}
                        onChange={(event) =>
                          changeSchoolAdmin(profile.id, event.target.value)
                        }
                      >
                        <option value="">
                          {isPrimaryAdmin
                            ? "Primary superadmin"
                            : "No school viewer access"}
                        </option>
                        {data.schools.map((school) => (
                          <option
                            key={school.id}
                            value={school.id}
                            disabled={!school.is_active}
                          >
                            {school.name} · {school.city}, {school.state}
                            {!school.is_active ? " (inactive)" : ""}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4">
                      {profile.role === "teacher" ? (
                        <select
                          className="field min-w-48"
                          value={schoolByTeacher.get(profile.id) || ""}
                          aria-label={`Student signup review school for ${profile.display_name || "this user"}`}
                          disabled={isPrimaryAdmin}
                          onChange={(event) =>
                            changeTeacherSchool(profile.id, event.target.value)
                          }
                        >
                          <option value="">No signup review access</option>
                          {data.schools.map((school) => (
                            <option
                              key={school.id}
                              value={school.id}
                              disabled={!school.is_active}
                            >
                              {school.name} · {school.city}, {school.state}
                              {!school.is_active ? " (inactive)" : ""}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-slate-400">Not a teacher</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {profile.role === "student" && !isPrimaryAdmin ? (
                        <Link
                          className="button-secondary inline-flex min-h-10 items-center justify-center whitespace-nowrap"
                          to={`/academy/admin/students/${profile.id}`}
                        >
                          Manage account
                        </Link>
                      ) : (
                        isPrimaryAdmin ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          <button
                            className="button-secondary inline-flex min-h-10 items-center justify-center whitespace-nowrap"
                            type="button"
                            onClick={() => {
                              setAccountTarget(profile);
                              setAccountName(profile.display_name ?? "");
                              setAccountEmail(profile.email ?? "");
                              setAccountPassword("");
                              setAccountPasswordConfirm("");
                            }}
                          >
                            Edit login
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}
