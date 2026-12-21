import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAutoRefresh } from "../hooks/useAutoRefresh";
import { useAcademyAuth } from "../hooks/useAcademyAuth";
import {
  adminCreateAcademyStudent,
  assignAcademyStudentLevel,
  getAcademySchools,
  getAcademyTeacherCourses,
  getAcademyTeacherStudents,
} from "../lib/academy";
import { supabase } from "../lib/supabase";
import { getAcademyPasswordProblems } from "../lib/password";
import { friendlyError } from "../lib/utils";
import AcademyStudentSignupRequests from "../components/academy/AcademyStudentSignupRequests";

export default function AcademyAdminStudents() {
  const { isAdmin } = useAcademyAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState({ students: [], levels: [] });
  const [schoolOptions, setSchoolOptions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [state, setState] = useState("loading");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState(location.state?.message ?? "");
  const [createError, setCreateError] = useState("");
  const [optionsError, setOptionsError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creatingStudent, setCreatingStudent] = useState(false);
  const [newStudent, setNewStudent] = useState({
    displayName: "",
    email: "",
    password: "",
    confirmPassword: "",
    schoolId: "",
    courseId: "",
  });
  const [stateFilter, setStateFilter] = useState("");
  const [schoolFilter, setSchoolFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const loadingRef = useRef(false);
  const refreshAfterLoadRef = useRef(false);
  useEffect(() => {
    if (!location.state?.message) return;
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);
  const load = useCallback(
    async function loadStudents(background = false) {
      if (loadingRef.current) {
        if (background) refreshAfterLoadRef.current = true;
        return;
      }
      loadingRef.current = true;
      if (background) setRefreshing(true);
      try {
        const result = await getAcademyTeacherStudents();
        if (result.data) setData(result.data);
        if (!background || !result.error) {
          setState(result.error ? "error" : "ready");
        }
      } finally {
        loadingRef.current = false;
        setRefreshing(false);
        if (refreshAfterLoadRef.current) {
          refreshAfterLoadRef.current = false;
          loadStudents(true);
        }
      }
    },
    [],
  );
  useEffect(() => {
    if (!supabase) return undefined;
    const channel = supabase
      .channel("admin-student-class-membership")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "academy_class_members",
        },
        () => load(true),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);
  useAutoRefresh(load);
  useEffect(() => {
    let cancelled = false;
    async function loadOptions() {
      try {
        const [schoolResult, courseResult] = await Promise.all([
          getAcademySchools(),
          getAcademyTeacherCourses(),
        ]);
        if (cancelled) return;
        setSchoolOptions(schoolResult.data ?? []);
        setCourses(
          (courseResult.data ?? []).filter(
            (course) => course.is_active !== false,
          ),
        );
        if (schoolResult.error || courseResult.error) {
          setOptionsError(
            friendlyError(
              schoolResult.error || courseResult.error,
              "Schools and courses could not be loaded.",
            ),
          );
        }
      } catch (error) {
        if (!cancelled) {
          setOptionsError(
            friendlyError(error, "Schools and courses could not be loaded."),
          );
        }
      }
    }
    loadOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  function updateNewStudent(field, value) {
    setNewStudent((current) => ({ ...current, [field]: value }));
  }

  async function createStudent(event) {
    event.preventDefault();
    setCreateError("");
    setMessage("");
    if (newStudent.password !== newStudent.confirmPassword) {
      setCreateError("The temporary passwords do not match.");
      return;
    }
    const passwordProblems = getAcademyPasswordProblems(newStudent.password);
    if (passwordProblems.length) {
      setCreateError(
        `The temporary password needs ${passwordProblems.join(", ").toLowerCase()}.`,
      );
      return;
    }
    setCreatingStudent(true);
    let result;
    try {
      const accountDetails = {
        displayName: newStudent.displayName,
        email: newStudent.email,
        password: newStudent.password,
        schoolId: newStudent.schoolId,
        courseId: newStudent.courseId,
      };
      result = await adminCreateAcademyStudent(accountDetails);
      if (
        result.error &&
        /same name is already recorded at this school/i.test(
          String(result.error.message ?? ""),
        ) &&
        window.confirm(
          "A student with this name already exists at the selected school. Confirm only if this is a different learner with the same name.",
        )
      ) {
        result = await adminCreateAcademyStudent({
          ...accountDetails,
          possibleDuplicateOverride: true,
        });
      }
    } catch (error) {
      setCreateError(
        friendlyError(error, "The student account could not be created."),
      );
      return;
    } finally {
      setCreatingStudent(false);
    }
    if (result.error) {
      setCreateError(
        friendlyError(result.error, "The student account could not be created."),
      );
      return;
    }
    if (!result.data) {
      setCreateError("The account was created, but no confirmation was returned.");
      return;
    }
    setMessage(
      `${result.data.display_name} was added. Registration number: ${result.data.registration_number}. Share the temporary password securely; it is not shown again.`,
    );
    setNewStudent({
      displayName: "",
      email: "",
      password: "",
      confirmPassword: "",
      schoolId: "",
      courseId: "",
    });
    setShowCreateForm(false);
    await load();
  }

  async function changeCourse(studentId, courseId) {
    const { error } = await assignAcademyStudentLevel(studentId, courseId);
    setMessage(friendlyError(error, "Student course updated."));
    if (!error) await load();
  }
  const students = data.students
    .filter((student) => {
      if (!student) return false;
      const searchText = `${student.display_name || ""} ${student.email || ""} ${student.academy_registration_codes?.registration_number || ""} ${student.academy_schools?.name || ""} ${student.academy_schools?.code || ""}`;
      return (
        searchText.toLowerCase().includes(search.toLowerCase()) &&
        (!stateFilter || student.state === stateFilter) &&
        (!schoolFilter || student.school_id === schoolFilter) &&
        (!courseFilter || student.current_course_id === courseFilter)
      );
    })
    .sort(
      (a, b) =>
        Number(b.awaitingClassAssignment === true) -
        Number(a.awaitingClassAssignment === true),
    );
  const states = ["Plateau", "Kwara", "Lagos", "Abuja", "Other"];
  const schools = data.students
    .map((student) => student?.academy_schools)
    .filter(Boolean)
    .filter(
      (school, index, all) =>
        all.findIndex((item) => item.id === school.id) === index,
    );
  const levels = data.levels;
  const unassignedCourseCount = data.students.filter(
    (student) => !student.current_course_id,
  ).length;
  return (
    <div className="space-y-8">
      <header className="always-dark relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-cyan-950 p-5 text-white shadow-xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[28px] border-cyan-100/10 sm:-right-8 sm:-top-28 sm:h-80 sm:w-80 sm:border-[36px]"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="inline-flex items-center rounded-full border border-cyan-100/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-cyan-100">
              Admin control center
            </p>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Registered students
            </h1>
            <p className="mt-2 text-sm text-slate-200">
              {state === "ready"
                ? `${data.students.length} student${data.students.length === 1 ? "" : "s"} registered`
                : "Loading registered students..."}
            </p>
          </div>
          <div className="relative flex w-full flex-wrap gap-2 sm:w-auto">
            <button
              type="button"
              className="button-secondary min-h-11 bg-white/10 text-white hover:bg-white/20"
              onClick={() => load(true)}
              disabled={refreshing}
            >
              {refreshing ? "Refreshing..." : "Refresh students"}
            </button>
            {isAdmin && (
              <button
                type="button"
                className="button-primary min-h-11 w-full sm:w-auto"
                onClick={() => {
                  setCreateError("");
                  if (showCreateForm) {
                    setNewStudent({
                      displayName: "",
                      email: "",
                      password: "",
                      confirmPassword: "",
                      schoolId: "",
                      courseId: "",
                    });
                  }
                  setShowCreateForm(!showCreateForm);
                }}
                aria-expanded={showCreateForm}
                aria-controls="manual-student-form"
              >
                {showCreateForm ? "Cancel manual add" : "Add student manually"}
              </button>
            )}
          </div>
        </div>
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
        <AcademyStudentSignupRequests
          scopeLabel="Superadmin"
          onReviewed={() => load(true)}
        />
      )}
      {isAdmin && showCreateForm && (
        <form
          id="manual-student-form"
          className="space-y-4 rounded-2xl border border-cyan-200 bg-white p-4 shadow-sm dark:border-cyan-900 dark:bg-slate-900 sm:p-6"
          onSubmit={createStudent}
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
              Superadmin only
            </p>
            <h2 className="mt-1 text-xl font-bold">Add a student account</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
              This bypasses public signup and email confirmation. The student
              account is activated immediately, receives a registration number,
              and can be assigned a course. Give the temporary password to the
              student through a secure channel.
            </p>
          </div>
          {createError && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200"
            >
              {createError}
            </p>
          )}
          {optionsError && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200"
            >
              {optionsError}
            </p>
          )}
          {!optionsError && schoolOptions.length === 0 && (
            <p
              role="status"
              className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
            >
              No active schools are available. Add or activate a school before
              creating a student.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="label">
              Student full name
              <input
                className="field mt-1"
                autoComplete="name"
                maxLength={120}
                required
                value={newStudent.displayName}
                onChange={(event) =>
                  updateNewStudent("displayName", event.target.value)
                }
              />
            </label>
            <label className="label">
              Student email
              <input
                className="field mt-1"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                value={newStudent.email}
                onChange={(event) => updateNewStudent("email", event.target.value)}
              />
            </label>
            <label className="label">
              School
              <select
                className="field mt-1"
                required
                value={newStudent.schoolId}
                onChange={(event) =>
                  updateNewStudent("schoolId", event.target.value)
                }
              >
                <option value="">Select a school</option>
                {schoolOptions.map((school) => (
                  <option key={school.id} value={school.id}>
                    {school.name}
                    {school.city ? ` · ${school.city}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="label">
              Course
              <select
                className="field mt-1"
                value={newStudent.courseId}
                onChange={(event) =>
                  updateNewStudent("courseId", event.target.value)
                }
              >
                <option value="">No course assignment yet</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="label">
              Temporary password
              <input
                className="field mt-1"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={newStudent.password}
                onChange={(event) =>
                  updateNewStudent("password", event.target.value)
                }
                aria-describedby="manual-student-password-hint"
              />
            </label>
            <label className="label">
              Confirm temporary password
              <input
                className="field mt-1"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={newStudent.confirmPassword}
                onChange={(event) =>
                  updateNewStudent("confirmPassword", event.target.value)
                }
              />
            </label>
          </div>
          <p
            id="manual-student-password-hint"
            className="text-xs leading-5 text-slate-500"
          >
            Use at least 8 characters with uppercase and lowercase letters, a
            number, and a symbol.
          </p>
          <button
            className="button-primary w-full sm:w-auto"
            type="submit"
            disabled={
              creatingStudent ||
              schoolOptions.length === 0 ||
              Boolean(optionsError)
            }
          >
            {creatingStudent ? "Creating student..." : "Create student account"}
          </button>
        </form>
      )}
      <section
        aria-label="Student overview"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        {[
          ["Registered students", state === "ready" ? data.students.length : "—"],
          ["Shown after filters", state === "ready" ? students.length : "—"],
          ["Course unassigned", state === "ready" ? unassignedCourseCount : "—"],
        ].map(([label, value]) => (
          <article
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
          >
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {label}
            </p>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-950 dark:text-white">
              {value}
            </p>
          </article>
        ))}
      </section>
      <section
        aria-label="Student search and filters"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
      >
        <div className="mb-4">
          <h2 className="font-bold">Find students</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Search student details or narrow the list by location, school, or course.
          </p>
        </div>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              className="field min-w-0 w-full"
              aria-label="Search students"
              placeholder="Search by name, email, registration number, or school..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              className="field min-w-0 w-full"
              aria-label="Filter by state"
              value={stateFilter}
              onChange={(event) => setStateFilter(event.target.value)}
            >
              <option value="">All states</option>
              {states.map((state) => (
                <option key={state}>{state}</option>
              ))}
            </select>
            <select
              className="field min-w-0 w-full"
              aria-label="Filter by school"
              value={schoolFilter}
              onChange={(event) => setSchoolFilter(event.target.value)}
            >
              <option value="">All schools</option>
              {schools.map((school) => (
                <option key={school.id} value={school.id}>
                  {school.name}
                </option>
              ))}
            </select>
            <select
              className="field min-w-0 w-full"
              aria-label="Filter by current course"
              value={courseFilter}
              onChange={(event) => setCourseFilter(event.target.value)}
            >
              <option value="">All courses</option>
              {levels.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.title}
                </option>
              ))}
            </select>
          </div>
      </section>
      {state === "loading" && <p>Loading students...</p>}
      {state === "error" && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          Students could not be loaded.
        </p>
      )}
      {state === "ready" && (
        <div>
          {!students.length && (
            <p className="mb-4 rounded-xl border border-dashed border-slate-300 p-5 text-sm dark:border-slate-700">
              No students match these filters.
            </p>
          )}
          <div className="space-y-3 md:hidden">
            {students.map((student) => (
              <article
                key={student.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex min-w-0 items-start justify-between gap-2 sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words font-semibold">
                      {student.display_name || "Unnamed student"}
                    </h2>
                    {student.awaitingClassAssignment && (
                      <span className="mt-1 inline-flex rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                        New member · waiting for a class
                      </span>
                    )}
                    {student.possible_duplicate_of && (
                      <span className="mt-1 inline-flex rounded-full bg-rose-100 px-2 py-1 text-xs font-semibold text-rose-900 dark:bg-rose-900/50 dark:text-rose-100">
                        Possible duplicate · review identity
                      </span>
                    )}
                    <p className="mt-1 break-all text-xs text-slate-500">
                      {student.email || "No email on file"}
                    </p>
                    <p className="mt-1 break-all text-sm font-medium text-cyan-700 dark:text-cyan-300">
                      {student.academy_registration_codes?.registration_number || "Registration not assigned"}
                    </p>
                    <p className="mt-1 break-words text-sm text-slate-500">
                      {student.academy_schools?.name || "Other"} ·{" "}
                      {student.state || "Not set"}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end">
                    <Link
                      className="inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-semibold text-blue-600"
                      to={`/academy/admin/students/${student.id}`}
                    >
                      Profile
                    </Link>
                    <Link
                      className="inline-flex min-h-10 max-w-32 items-center rounded-lg px-2 text-right text-xs font-semibold text-cyan-700 dark:text-cyan-300 sm:text-sm"
                      to={`/academy/admin/registrations?student=${student.id}`}
                    >
                      Assign registration
                    </Link>
                  </div>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="label text-xs">
                    Current course
                    <select
                      className="field mt-1"
                      value={student.current_course_id || ""}
                      onChange={(event) =>
                        changeCourse(student.id, event.target.value)
                      }
                    >
                      <option value="">Unassigned</option>
                      {data.levels.map((level) => (
                        <option key={level.id} value={level.id}>
                          {level.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="text-sm text-slate-500">
                    <span className="block text-xs uppercase tracking-wide">
                      Activity
                    </span>
                    <span className="mt-1 block font-semibold text-slate-700 dark:text-slate-200">
                      {Math.floor((student.activity?.seconds ?? 0) / 60)} min ·
                      Updated{" "}
                      {new Date(student.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 md:block">
            <table className="min-w-[1280px] text-left text-sm">
              <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-4">Name</th>
                  <th className="px-5 py-4">Course</th>
                  <th className="px-5 py-4">Registration No.</th>
                  <th className="px-5 py-4">School</th>
                  <th className="px-5 py-4">State</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Academy time</th>
                  <th className="px-5 py-4">Last active</th>
                  <th className="px-5 py-4">Progress</th>
                  <th className="px-5 py-4">Updated</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {students.map((student) => (
                  <tr
                    key={student.id}
                    className="transition-colors hover:bg-cyan-50/40 dark:hover:bg-slate-800/60"
                  >
                    <td className="px-5 py-4">
                      <span className="font-semibold">
                        {student.display_name || "Unnamed student"}
                      </span>
                      {student.awaitingClassAssignment && (
                        <span className="mt-1 block w-fit rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                          New member · waiting for a class
                        </span>
                      )}
                      <span className="mt-1 block text-xs text-slate-500">
                        {student.email || "No email on file"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <select
                        className="field"
                        value={student.current_course_id || ""}
                        onChange={(event) =>
                          changeCourse(student.id, event.target.value)
                        }
                      >
                        <option value="">Unassigned</option>
                        {data.levels.map((level) => (
                          <option key={level.id} value={level.id}>
                            {level.title}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4 font-semibold tracking-[0.1em]">
                      {student.academy_registration_codes?.registration_number || "Unassigned"}
                    </td>
                    <td className="px-5 py-4">
                      {student.academy_schools?.name || "Other"}
                    </td>
                    <td className="px-5 py-4">{student.state || "Not set"}</td>
                    <td className="px-5 py-4 capitalize">
                      {student.enrollment?.status || "Unassigned"}
                    </td>
                    <td className="px-5 py-4">
                      {Math.floor((student.activity?.seconds ?? 0) / 60)} min
                    </td>
                    <td className="px-5 py-4">
                      {student.activity?.lastActive
                        ? new Date(student.activity.lastActive).toLocaleDateString()
                        : "Not active"}
                    </td>
                    <td className="px-5 py-4">
                      {student.completedLessons ?? 0} lessons
                    </td>
                    <td className="px-5 py-4">
                      {new Date(student.updated_at).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-3">
                        <Link
                          className="font-semibold text-blue-600"
                          to={`/academy/admin/students/${student.id}`}
                        >
                          View profile
                        </Link>
                        <Link
                          className="font-semibold text-cyan-700"
                          to={`/academy/admin/registrations?student=${student.id}`}
                        >
                          Assign registration
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
