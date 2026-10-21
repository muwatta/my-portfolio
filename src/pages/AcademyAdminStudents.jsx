import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAutoRefresh } from "../hooks/useAutoRefresh";
import { useAcademyAuth } from "../hooks/useAcademyAuth";
import {
  adminCreateAcademyStudent,
  adminGetAcademyStudentRequests,
  adminReviewAcademyStudentRequest,
  assignAcademyStudentLevel,
  getAcademySchools,
  getAcademyTeacherCourses,
  getAcademyTeacherStudents,
} from "../lib/academy";
import { supabase } from "../lib/supabase";
import { getAcademyPasswordProblems } from "../lib/password";
import { friendlyError } from "../lib/utils";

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
  const [studentRequests, setStudentRequests] = useState([]);
  const [requestsError, setRequestsError] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [requestPasswords, setRequestPasswords] = useState({});
  const [requestNotes, setRequestNotes] = useState({});
  const [reviewingRequest, setReviewingRequest] = useState(null);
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
  const loadStudentRequests = useCallback(async () => {
    if (!isAdmin) return;
    const result = await adminGetAcademyStudentRequests();
    if (result.error) {
      setRequestsError(
        friendlyError(result.error, "Pending student requests could not be loaded."),
      );
      return;
    }
    setStudentRequests(result.data ?? []);
    setRequestsError("");
  }, [isAdmin]);
  useEffect(() => {
    loadStudentRequests();
  }, [loadStudentRequests]);
  useAutoRefresh(loadStudentRequests);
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
      result = await adminCreateAcademyStudent({
        displayName: newStudent.displayName,
        email: newStudent.email,
        password: newStudent.password,
        schoolId: newStudent.schoolId,
        courseId: newStudent.courseId,
      });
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
  async function reviewStudentRequest(request, approve) {
    const password = requestPasswords[request.id] ?? "";
    if (approve && getAcademyPasswordProblems(password).length) {
      setRequestsError(
        "Set a temporary password with at least 8 characters, including uppercase, lowercase, a number, and a symbol.",
      );
      return;
    }
    if (
      !approve &&
      !window.confirm(`Reject the account request for ${request.display_name}?`)
    ) return;
    setReviewingRequest(request.id);
    setRequestsError("");
    setRequestMessage("");
    try {
      const result = await adminReviewAcademyStudentRequest({
        requestId: request.id,
        password,
        reviewNote: requestNotes[request.id],
        approve,
      });
      if (result.error) {
        setRequestsError(
          friendlyError(result.error, "The student request could not be reviewed."),
        );
        return;
      }
      if (approve) {
        setRequestMessage(
          `${result.data.display_name} was approved. Registration number: ${result.data.registration_number}. Share the temporary password securely; it is not shown again.`,
        );
      } else {
        setRequestMessage(`${request.display_name}'s request was rejected.`);
      }
      setRequestPasswords((current) => ({ ...current, [request.id]: "" }));
      setRequestNotes((current) => ({ ...current, [request.id]: "" }));
      await Promise.all([loadStudentRequests(), load(true)]);
    } catch (error) {
      setRequestsError(
        friendlyError(error, "The student request could not be reviewed."),
      );
    } finally {
      setReviewingRequest(null);
    }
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
  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-600 dark:text-cyan-300">
          Admin control center
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Registered students</h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {state === "ready"
                ? `${data.students.length} student${data.students.length === 1 ? "" : "s"} registered`
                : "Loading registered students..."}
            </p>
          </div>
          <button
            type="button"
            className="button-secondary"
            onClick={() => load(true)}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh students"}
          </button>
          {isAdmin && (
            <button
              type="button"
              className="button-primary w-full sm:w-auto"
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
        <section
          aria-labelledby="pending-student-requests-heading"
          className="space-y-4 rounded-2xl border border-amber-200 bg-white p-4 shadow-sm dark:border-amber-900 dark:bg-slate-900 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                Superadmin review
              </p>
              <h2 id="pending-student-requests-heading" className="mt-1 text-xl font-bold">
                Student account requests
                <span className="ml-2 rounded-full bg-amber-100 px-2.5 py-1 align-middle text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                  {studentRequests.length}
                </span>
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Approving creates a confirmed account. Choose a temporary password and share it privately.
              </p>
            </div>
            <button
              type="button"
              className="button-secondary"
              onClick={loadStudentRequests}
            >
              Refresh requests
            </button>
          </div>
          {requestsError && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
              {requestsError}
            </p>
          )}
          {requestMessage && (
            <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              {requestMessage}
            </p>
          )}
          {!requestsError && studentRequests.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
              No student requests are waiting for approval.
            </p>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {studentRequests.map((request) => {
                const school = Array.isArray(request.academy_schools)
                  ? request.academy_schools[0]
                  : request.academy_schools;
                const course = Array.isArray(request.academy_courses)
                  ? request.academy_courses[0]
                  : request.academy_courses;
                const busy = reviewingRequest === request.id;
                return (
                  <li
                    key={request.id}
                    className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold">{request.display_name}</h3>
                        <p className="break-all text-sm text-slate-600 dark:text-slate-300">
                          {request.email}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {school?.name || "School"}{course?.title ? ` · ${course.title}` : " · No course selected"}
                        </p>
                      </div>
                      <time className="text-xs text-slate-500 dark:text-slate-400">
                        {new Date(request.created_at).toLocaleDateString()}
                      </time>
                    </div>
                    <label className="label block">
                      Temporary password for approval
                      <input
                        className="field mt-1"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        value={requestPasswords[request.id] ?? ""}
                        onChange={(event) =>
                          setRequestPasswords((current) => ({
                            ...current,
                            [request.id]: event.target.value,
                          }))
                        }
                        disabled={busy}
                      />
                    </label>
                    <label className="label block">
                      Rejection note (optional)
                      <textarea
                        className="field mt-1"
                        maxLength={500}
                        rows={2}
                        value={requestNotes[request.id] ?? ""}
                        onChange={(event) =>
                          setRequestNotes((current) => ({
                            ...current,
                            [request.id]: event.target.value,
                          }))
                        }
                        disabled={busy}
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="button-primary"
                        onClick={() => reviewStudentRequest(request, true)}
                        disabled={busy}
                      >
                        {busy ? "Reviewing..." : "Approve and create account"}
                      </button>
                      <button
                        type="button"
                        className="button-secondary"
                        onClick={() => reviewStudentRequest(request, false)}
                        disabled={busy}
                      >
                        Reject request
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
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
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          className="field"
          aria-label="Search students"
          placeholder="Search by name, email, registration number, or school..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          className="field"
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
          className="field"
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
          className="field"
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
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">
                      {student.display_name || "Unnamed student"}
                    </h2>
                    {student.awaitingClassAssignment && (
                      <span className="mt-1 inline-flex rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                        New member · waiting for a class
                      </span>
                    )}
                    <p className="mt-1 break-all text-xs text-slate-500">
                      {student.email || "No email on file"}
                    </p>
                    <p className="mt-1 text-sm font-medium text-cyan-700 dark:text-cyan-300">
                      {student.academy_registration_codes?.registration_number || "Registration not assigned"}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {student.academy_schools?.name || "Other"} ·{" "}
                      {student.state || "Not set"}
                    </p>
                  </div>
                  <Link
                    className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-sm font-semibold text-blue-600"
                    to={`/academy/admin/students/${student.id}`}
                  >
                    Profile
                  </Link>
                  <Link
                    className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-cyan-700 dark:text-cyan-300"
                    to={`/academy/admin/registrations?student=${student.id}`}
                  >
                    Assign registration
                  </Link>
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
          <div className="hidden overflow-x-auto border border-slate-200 dark:border-slate-800 md:block">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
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
                  <tr key={student.id}>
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
