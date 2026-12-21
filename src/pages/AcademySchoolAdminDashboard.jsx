import { useCallback, useState } from "react";
import {
  FiActivity,
  FiAward,
  FiBookOpen,
  FiClock,
  FiUserPlus,
  FiUsers,
} from "react-icons/fi";
import { useAutoRefresh } from "../hooks/useAutoRefresh";
import {
  assignAcademyStudentLevel,
  getAcademySchoolAdminDashboard,
  getAcademySchoolAdminStudentRequests,
  requestAcademySchoolStudent,
} from "../lib/academy";
import { friendlyError } from "../lib/utils";
import AcademyStudentSignupRequests from "../components/academy/AcademyStudentSignupRequests";
import AcademyLeaderboardAudit from "../components/academy/AcademyLeaderboardAudit";
import AcademyChildSafetyControls from "../components/academy/AcademyChildSafetyControls";
import AcademyBulkChildSafetyReview from "../components/academy/AcademyBulkChildSafetyReview";

const formatActivity = (value) => {
  if (!value) return "No activity recorded";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "No activity recorded" : date.toLocaleString();
};

const formatLearningTime = (seconds) => {
  const value = Number(seconds);
  const totalMinutes = Math.floor(
    (Number.isFinite(value) ? Math.max(value, 0) : 0) / 60,
  );
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (!hours) return `${minutes}m`;
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
};

export default function AcademySchoolAdminDashboard() {
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading");
  const [message, setMessage] = useState("");
  const [busyStudent, setBusyStudent] = useState(null);
  const [requests, setRequests] = useState([]);
  const [requestError, setRequestError] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [newStudent, setNewStudent] = useState({
    displayName: "",
    email: "",
    courseId: "",
  });

  const load = useCallback(async (background = false) => {
    const [result, requestResult] = await Promise.all([
      getAcademySchoolAdminDashboard(),
      getAcademySchoolAdminStudentRequests(),
    ]);
    if (background && result.error) return;
    setData(result.data);
    setState(result.error ? "error" : "ready");
    if (requestResult.error) {
      setRequestError(
        friendlyError(requestResult.error, "Your student requests could not be loaded."),
      );
    } else {
      setRequests(requestResult.data ?? []);
      setRequestError("");
    }
  }, []);
  useAutoRefresh(load);

  async function submitStudentRequest(event) {
    event.preventDefault();
    setSubmittingRequest(true);
    setRequestError("");
    setRequestMessage("");
    try {
      const { error } = await requestAcademySchoolStudent(newStudent);
      if (error) {
        setRequestError(
          friendlyError(error, "The student request could not be submitted."),
        );
        return;
      }
      setRequestMessage(
        "Request sent for superadmin approval. No account is created until it is approved.",
      );
      setNewStudent({ displayName: "", email: "", courseId: "" });
      await load(true);
    } catch (error) {
      setRequestError(
        friendlyError(error, "The student request could not be submitted."),
      );
    } finally {
      setSubmittingRequest(false);
    }
  }

  async function changeCourse(studentId, courseId) {
    setBusyStudent(studentId);
    setMessage("");
    const { error } = await assignAcademyStudentLevel(studentId, courseId);
    setBusyStudent(null);
    setMessage(
      friendlyError(
        error,
        "Student course updated. Their progress and achievements are unchanged.",
      ),
    );
    if (!error) await load();
  }

  const students = data?.students ?? [];
  const courses = data?.courses ?? [];
  const activeLearners = students.filter((student) => {
    if (!student.last_active_at) return false;
    return Date.now() - new Date(student.last_active_at).getTime() < 15 * 60 * 1000;
  }).length;
  const totalLessons = students.reduce(
    (total, student) => total + Number(student.completed_lessons ?? 0),
    0,
  );
  const totalLearningSeconds = students.reduce(
    (total, student) => total + Number(student.learning_seconds ?? 0),
    0,
  );
  const totalPoints = students.reduce(
    (total, student) => total + Number(student.verified_points ?? 0),
    0,
  );
  const stats = [
    {
      label: "Students",
      value: students.length,
      Icon: FiUsers,
      tone: "cyan",
    },
    {
      label: "Active learners",
      detail: "In the last 15 minutes",
      value: activeLearners,
      Icon: FiActivity,
      tone: "emerald",
    },
    {
      label: "Lessons completed",
      value: totalLessons,
      Icon: FiBookOpen,
      tone: "violet",
    },
    {
      label: "Learning time",
      value: formatLearningTime(totalLearningSeconds),
      Icon: FiClock,
      tone: "amber",
    },
    {
      label: "Verified points",
      value: totalPoints,
      Icon: FiAward,
      tone: "blue",
    },
  ];
  const statToneClasses = {
    cyan: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200",
    emerald:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
    violet:
      "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
    amber:
      "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
    blue: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  };
  const requestStatusClasses = {
    pending:
      "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
    processing:
      "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
    approved:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
    rejected:
      "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="always-dark relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-cyan-950 p-4 text-white shadow-xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[28px] border-cyan-100/10 sm:-right-10 sm:-top-28 sm:h-80 sm:w-80 sm:border-[36px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-1/4 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl"
        />
        <div className="relative max-w-3xl">
          <p className="inline-flex items-center rounded-full border border-cyan-100/20 bg-white/10 px-3 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-cyan-100 sm:text-xs sm:tracking-[0.16em]">
            School administrator dashboard
          </p>
          <h1 className="mt-4 break-words text-3xl font-extrabold leading-tight tracking-tight text-white sm:mt-5 sm:text-4xl">
            {data?.school?.name || "Your school"}
          </h1>
          {data?.school && (
            <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm font-medium text-slate-200 sm:text-base">
              <span>{data.school.city}</span>
              <span aria-hidden="true" className="text-cyan-300">·</span>
              <span>{data.school.state}</span>
            </p>
          )}
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-200 sm:mt-5 sm:text-base sm:leading-7">
            Your view is limited to students at your assigned school. Update a
            student’s course at any time; their achievements stay with them.
          </p>
        </div>
      </header>

        <AcademyLeaderboardAudit />
        {message && (
          <p role="status" className="rounded-lg bg-cyan-50 p-3 text-sm text-cyan-950">
            {message}
          </p>
        )}
        {state === "loading" && (
          <p role="status" aria-live="polite">
            Loading your school’s students and progress...
          </p>
        )}
        {state === "error" && (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            Your school dashboard could not be loaded. Please refresh or contact
            the primary administrator if the problem continues.
          </p>
        )}
        {state === "ready" && (
          <>
            <section aria-labelledby="school-overview-heading" className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-800 dark:text-cyan-300">
                  School snapshot
                </p>
                <h2 id="school-overview-heading" className="mt-1 text-xl font-extrabold tracking-tight">
                  Learning at a glance
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-5">
                {stats.map(({ label, detail, value, Icon, tone }) => (
                  <article
                    key={label}
                    className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl sm:p-5"
                  >
                    <div className="flex items-start justify-between gap-2 sm:gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold leading-5 text-slate-600 dark:text-slate-300 sm:text-sm">
                          {label}
                        </p>
                        {detail && (
                          <p className="mt-0.5 hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
                            {detail}
                          </p>
                        )}
                      </div>
                      <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl sm:h-10 sm:w-10 ${statToneClasses[tone]}`}
                      >
                        <Icon aria-hidden="true" className="text-lg sm:text-xl" />
                      </span>
                    </div>
                    <p className="mt-4 truncate text-2xl font-extrabold leading-none tabular-nums tracking-tight text-slate-950 dark:text-white sm:mt-5 sm:text-3xl">
                      {value}
                    </p>
                  </article>
                ))}
              </div>
              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                Learning time counts visible, recently active study time and is
                shown to the minute. Verified points are awarded separately for
                completed work. “Active in last 15 min” reflects recent session activity.
              </p>
            </section>
            <section
              aria-labelledby="request-student-heading"
              className="grid gap-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.85fr)]"
            >
              <div>
                <div className="flex items-center gap-3">
                  <span className="rounded-xl bg-cyan-100 p-3 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200">
                    <FiUserPlus aria-hidden="true" />
                  </span>
                  <div>
                    <h2 id="request-student-heading" className="text-xl font-bold">
                      Request a student account
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      Student accounts are created only after an authorized reviewer approves the request.
                    </p>
                  </div>
                </div>
                <form className="mt-5 space-y-4" onSubmit={submitStudentRequest}>
                  <label className="label block">
                    Student full name
                    <input
                      className="field mt-1"
                      autoComplete="name"
                      maxLength={120}
                      required
                      value={newStudent.displayName}
                      onChange={(event) =>
                        setNewStudent((current) => ({
                          ...current,
                          displayName: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="label block">
                    Student email
                    <input
                      className="field mt-1"
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      required
                      value={newStudent.email}
                      onChange={(event) =>
                        setNewStudent((current) => ({
                          ...current,
                          email: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="label block">
                    Initial course (optional)
                    <select
                      className="field mt-1"
                      value={newStudent.courseId}
                      onChange={(event) =>
                        setNewStudent((current) => ({
                          ...current,
                          courseId: event.target.value,
                        }))
                      }
                    >
                      <option value="">Assign a course later</option>
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  {requestError && (
                    <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
                      {requestError}
                    </p>
                  )}
                  {requestMessage && (
                    <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                      {requestMessage}
                    </p>
                  )}
                  <button
                    className="button-primary w-full sm:w-auto"
                    type="submit"
                    disabled={submittingRequest}
                  >
                    {submittingRequest ? "Sending request..." : "Send for approval"}
                  </button>
                </form>
              </div>
              <div className="border-t border-slate-200 pt-5 dark:border-slate-700 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <h3 className="font-semibold">Your submitted requests</h3>
                {!requests.length ? (
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                    Requests you submit will appear here with their review status.
                  </p>
                ) : (
                  <ul className="mt-3 max-h-80 space-y-3 overflow-y-auto">
                    {requests.map((request) => (
                      <li
                        key={request.request_id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-950/40"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold">{request.display_name}</p>
                            <p className="break-all text-xs text-slate-500 dark:text-slate-400">
                              {request.email}
                            </p>
                            {request.course_title && (
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {request.course_title}
                              </p>
                            )}
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                              requestStatusClasses[request.status] ??
                              "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                            }`}
                          >
                            {request.status}
                          </span>
                        </div>
                        {request.review_note && (
                          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                            {request.review_note}
                          </p>
                        )}
                        {request.reviewed_at && (
                          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                            Reviewed {formatActivity(request.reviewed_at)}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
            <AcademyStudentSignupRequests
              heading="Review student signups"
              scopeLabel="Your school"
              onReviewed={() => load(true)}
            />
            <AcademyBulkChildSafetyReview
              schoolId={data?.school?.id}
              students={students}
              courses={courses}
              onApplied={() => load(true)}
            />
            <section aria-labelledby="school-students-heading" className="space-y-4">
              <div>
                <h2 id="school-students-heading" className="text-xl font-extrabold tracking-tight sm:text-2xl">
                  Your students
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Review learning progress and assign a different active course.
                </p>
              </div>
              {!students.length ? (
                <p className="rounded-2xl border border-dashed border-slate-300 p-5 text-sm dark:border-slate-700">
                  No students are currently registered to this school.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                  {students.map((student) => (
                    <article
                      key={student.id}
                      className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-cyan-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-900 sm:p-5"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-cyan-100 to-indigo-100 text-sm font-extrabold uppercase text-indigo-900 dark:from-cyan-950 dark:to-indigo-950 dark:text-cyan-100"
                        >
                          {(student.display_name || "S")
                            .trim()
                            .slice(0, 1)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="break-words font-bold leading-5">
                            {student.display_name || "Unnamed student"}
                          </p>
                          <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">
                            {student.email || "No email on file"}
                          </p>
                          {student.registration_number && (
                            <p className="mt-1 text-xs font-semibold text-cyan-800 dark:text-cyan-300">
                              {student.registration_number}
                            </p>
                          )}
                        </div>
                      </div>
                      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950/60">
                        <div>
                          <dt className="text-xs text-slate-500 dark:text-slate-400">
                            Lessons completed
                          </dt>
                          <dd className="mt-1 font-bold tabular-nums">
                            {Number(student.completed_lessons ?? 0)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-slate-500 dark:text-slate-400">
                            Verified points
                          </dt>
                          <dd className="mt-1 font-bold tabular-nums">
                            {Number(student.verified_points ?? 0)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-slate-500 dark:text-slate-400">
                            Learning time
                          </dt>
                          <dd className="mt-1 text-sm font-semibold">
                            {formatLearningTime(student.learning_seconds)}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-xs text-slate-500 dark:text-slate-400">
                            Last active
                          </dt>
                          <dd className="mt-1 break-words text-xs font-medium text-slate-700 dark:text-slate-300">
                            {formatActivity(student.last_active_at)}
                          </dd>
                        </div>
                      </dl>
                      <label className="label mt-4 block">
                        Learning course
                        <select
                          className="field mt-1"
                          value={student.current_course_id || ""}
                          aria-label={`Course for ${student.display_name || "student"}`}
                          disabled={busyStudent === student.id}
                          onChange={(event) =>
                            changeCourse(student.id, event.target.value)
                          }
                        >
                          <option value="">No active course</option>
                          {courses.map((course) => (
                            <option key={course.id} value={course.id}>
                              {course.title}
                            </option>
                          ))}
                        </select>
                      </label>
                      {busyStudent === student.id && (
                        <p className="mt-2 text-xs font-medium text-cyan-800 dark:text-cyan-300">
                          Updating course…
                        </p>
                      )}
                      <AcademyChildSafetyControls studentId={student.id} />
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
    </div>
  );
}
