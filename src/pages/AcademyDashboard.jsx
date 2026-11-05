import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiAward, FiBookOpen, FiCalendar, FiClock, FiTarget } from "react-icons/fi";
import { useAcademyAuth } from "../hooks/useAcademyAuth";
import {
  getAcademyAvailableExams,
  getAcademyAssignments,
  getAcademyProgress,
  getAcademyStudentHome,
  getAcademyStudentOverview,
  getActiveCourseForStudent,
} from "../lib/academy";
import ProgressBar from "../components/academy/ProgressBar";
import NetworkRescue from "../components/academy/NetworkRescue";
import PasswordPolicyNotice from "../components/academy/PasswordPolicyNotice";
import { fetchWithOfflineFallback } from "../lib/academyOffline";
import { OFFLINE_STORES } from "../lib/offlineStore";
import { Skeleton } from "../components/ui/Skeleton";

export default function AcademyDashboard() {
  const { profile, user } = useAcademyAuth();
  const name = profile?.display_name || user?.email?.split("@")[0] || "Student";
  const [progress, setProgress] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [exams, setExams] = useState([]);
  const [overview, setOverview] = useState(null);
  const [home, setHome] = useState(null);
  const [homeOffline, setHomeOffline] = useState(false);
  const [reload, setReload] = useState(0);
  const [sectionState, setSectionState] = useState({
    progress: "loading",
    assignments: "loading",
    exams: "loading",
    overview: "loading",
    home: "loading",
  });

  useEffect(() => {
    let cancelled = false;
    const loadSection = (key, request, onData, store, id) => {
      fetchWithOfflineFallback({
        userId: user.id,
        store,
        id,
        fetcher: request,
      })
        .then((result) => {
          if (cancelled) return;
          onData(result.data ?? null);
          setSectionState((current) => ({
            ...current,
            [key]: result.error ? "error" : "ready",
          }));
        })
        .catch(() => {
          if (!cancelled) {
            setSectionState((current) => ({ ...current, [key]: "error" }));
          }
        });
    };
    loadSection(
      "progress",
      () => getAcademyProgress(user.id),
      setProgress,
      OFFLINE_STORES.progress,
      "summary",
    );
    getActiveCourseForStudent(user.id)
      .then((course) => {
        if (cancelled) return;
        loadSection(
          "assignments",
          () => getAcademyAssignments(user.id),
          (data) => setAssignments(data ?? []),
          OFFLINE_STORES.assignments,
          `course:${course?.id ?? "none"}`,
        );
      })
      .catch(() => {
        if (!cancelled) {
          setSectionState((current) => ({ ...current, assignments: "error" }));
        }
      });
    loadSection(
      "exams",
      getAcademyAvailableExams,
      (data) => setExams(data ?? []),
      OFFLINE_STORES.metadata,
      "available-exams",
    );
    loadSection(
      "overview",
      () => getAcademyStudentOverview(user.id),
      setOverview,
      OFFLINE_STORES.progress,
      "overview",
    );
    getAcademyStudentHome(user.id)
      .then((result) => {
        if (cancelled) return;
        setHome(result.data ?? null);
        setHomeOffline(Boolean(result.offline));
        setSectionState((current) => ({
          ...current,
          home: result.error ? "error" : "ready",
        }));
      })
      .catch(() => {
        if (!cancelled) {
          setSectionState((current) => ({ ...current, home: "error" }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, reload]);

  // A failed section is usually the network, not a broken app. Say so plainly
  // and offer something to do, rather than showing an empty dashboard.
  const anyFailed = Object.values(sectionState).some(
    (value) => value === "error",
  );
  const anyLoading = Object.values(sectionState).some(
    (value) => value === "loading",
  );

  // The database decides what comes next, because only it knows the unlock chain
  // and which topics have actually been released.
  const resumeLesson = home?.continueLesson ?? home?.nextLesson ?? null;
  const dueSoon = home?.dueSoon ?? [];
  const course = home?.course ?? overview?.enrollment?.academy_courses;
  const learningMinutes = Math.floor((overview?.learningSeconds ?? 0) / 60);
  const hasCourse = Boolean(course);
  const dueSoonIds = new Set(dueSoon.map((task) => task.assignment_id));
  const dashboardAssignments = [
    ...dueSoon,
    ...assignments.filter((assignment) => !dueSoonIds.has(assignment.id)),
  ].slice(0, 4);
  const scheduledExams = exams.filter(
    (exam) =>
      ["scheduled", "active"].includes(exam.status) &&
      (!exam.ends_at || Date.parse(exam.ends_at) >= Date.now()),
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      {anyLoading && (
        <div
          className="rounded-xl border border-primary/20 bg-primary-soft p-3 text-sm text-primary"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          Loading your dashboard sections…
        </div>
      )}
      {anyFailed && (
        <NetworkRescue onRetry={() => setReload((value) => value + 1)} />
      )}
      {homeOffline && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          You’re viewing your saved learning snapshot. Work queued on this
          device will sync when you reconnect.
        </p>
      )}
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-5 text-white shadow-xl shadow-indigo-950/10 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-20 -z-10 h-64 w-64 rounded-full border-[28px] border-cyan-300/10 sm:h-80 sm:w-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-32 -z-10 h-44 w-44 rounded-full bg-indigo-400/10 blur-2xl"
        />
        <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-center lg:gap-10">
          <div>
            {sectionState.home === "loading" && (
              <div role="status" aria-label="Loading dashboard welcome" className="space-y-3">
                <Skeleton className="h-4 w-36 bg-white/20" rounded="rounded-full" />
                <Skeleton className="h-10 w-2/3 bg-white/20" />
                <Skeleton className="h-4 w-full max-w-xl bg-white/20" rounded="rounded-full" />
              </div>
            )}
            {sectionState.home !== "loading" && (
              <>
            <p className="inline-flex items-center rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-cyan-200">
              Your learning journey
            </p>
            <p className="mt-4 break-words text-sm font-semibold text-indigo-200">
              {course?.title || "Academy learning path"}
            </p>
            <h1 className="mt-3 break-words text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              Good to see you, {name}.
            </h1>
            {profile?.academy_registration_codes?.registration_number && (
              <p className="mt-3 text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">
                Reg. No.{" "}
                {profile.academy_registration_codes.registration_number}
              </p>
            )}
            <p className="mt-4 max-w-2xl text-sm font-medium leading-6 text-slate-100 sm:text-base sm:leading-7">
              {course?.title
                ? "Your learning path is ready. Pick up where you left off, one step at a time."
                : "Choose the learning path you want to explore. Once you pick a course, it becomes your current path."}
            </p>
              </>
            )}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                to={
                  resumeLesson
                    ? `/academy/lessons/${resumeLesson.lesson_id}`
                    : hasCourse
                      ? "/academy/lessons"
                      : "/academy/courses"
                }
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-cyan-300 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-950/20 transition hover:-translate-y-0.5 hover:bg-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:w-auto"
              >
                <FiBookOpen aria-hidden="true" />
                {resumeLesson
                  ? home?.continueLesson
                    ? "Continue your quest"
                    : "Start next quest"
                  : hasCourse
                    ? "Explore lessons"
                    : "Choose a learning path"}
              </Link>
            </div>
          </div>
          {hasCourse && (
            <aside className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 shadow-inner shadow-white/[0.03] backdrop-blur-sm sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-200">
                Current learning path
              </p>
              <h2 className="mt-3 text-lg font-bold leading-snug text-white">
                {course.title}
              </h2>
              <p className="mt-1 text-sm text-slate-200">
                {course.duration_weeks
                  ? `${course.duration_weeks}-week course`
                  : "Your active course"}
              </p>
              <div className="mt-6">
                <ProgressBar
                  value={progress?.completionPercent ?? 0}
                  label="Course progress"
                />
              </div>
              <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm">
                <span className="text-slate-200">Lessons completed</span>
                <span className="font-bold tabular-nums text-white">
                  {progress == null
                    ? "Loading"
                    : `${progress.completedLessons ?? 0} / ${progress.lessonCount ?? 0}`}
                </span>
              </div>
            </aside>
          )}
        </div>
      </section>
      {[
        sectionState.progress,
        sectionState.assignments,
        sectionState.overview,
        sectionState.home,
      ].includes("error") && (
        <p
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          Some dashboard sections are temporarily unavailable. The rest of your
          Academy remains usable.
        </p>
      )}
      <PasswordPolicyNotice userId={user.id} />
      {scheduledExams.length > 0 && (
        <section
          aria-labelledby="scheduled-tests-heading"
          className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-5 shadow-sm dark:border-indigo-900 dark:from-indigo-950/50 dark:via-slate-900 dark:to-cyan-950/30 sm:p-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700 dark:text-indigo-300">
                Ready when you are
              </p>
              <h2
                id="scheduled-tests-heading"
                className="mt-1 text-xl font-extrabold"
              >
                Tests
              </h2>
            </div>
            <Link
              className="text-sm font-bold text-indigo-700 hover:underline dark:text-indigo-300"
              to="/academy/exams"
            >
              All tests
            </Link>
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {scheduledExams.map((exam) => {
              const startsAt = Date.parse(exam.starts_at);
              const isOpen = startsAt <= Date.now();
              return (
                <li
                  key={exam.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/80 p-4 dark:border-slate-700 dark:bg-slate-900/80"
                >
                  <div className="min-w-0">
                    <h3 className="truncate font-bold">{exam.title}</h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {isOpen
                        ? "Open now"
                        : `Starts ${new Date(exam.starts_at).toLocaleString()}`}
                      {" · "}
                      {exam.duration_minutes} min
                    </p>
                  </div>
                  <Link
                    className="button-primary min-h-10 shrink-0"
                    to={`/academy/exams?exam=${encodeURIComponent(exam.id)}`}
                  >
                    {isOpen ? "Open test" : "View test"}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section
        aria-label="Learning at a glance"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 2xl:grid-cols-5"
      >
        {[
          {
            label: "Completed lessons",
            icon: FiBookOpen,
            tone: "cyan",
            value:
              progress == null ? "Loading" : (progress.completedLessons ?? 0),
            detail:
              progress == null
                ? "Progress is unavailable."
                : `${progress.lessonCount ?? 0} lessons in this course`,
          },
          {
            label: "Pending assignments",
            icon: FiTarget,
            tone: "amber",
            value:
              sectionState.assignments === "error"
                ? "Unavailable"
                : assignments.length,
            detail:
              sectionState.assignments === "error"
                ? "Assignments are unavailable."
                : assignments.length
                  ? "Keep your next deadline in sight."
                  : "No assignments yet.",
          },
          {
            label: "Current week",
            icon: FiCalendar,
            tone: "indigo",
            value:
              progress?.currentWeek == null || course?.duration_weeks == null
                ? "Loading"
                : `${progress.currentWeek} / ${course.duration_weeks}`,
            detail:
              progress == null
                ? "Course position is unavailable."
                : "Calculated from completed lessons.",
          },
          {
            label: "Learning time",
            icon: FiClock,
            tone: "emerald",
            value: overview == null ? "Loading" : `${learningMinutes} min`,
            detail:
              overview == null
                ? "Learning time is unavailable."
                : "Server-recorded active Academy time.",
          },
          {
            label: "Recent badges",
            icon: FiAward,
            tone: "violet",
            value:
              overview == null ? "Loading" : (overview.badges?.length ?? 0),
            detail:
              overview == null
                ? "Achievements are unavailable."
                : "Latest milestones from your learning journey.",
          },
        ].map((card) => {
          const Icon = card.icon;
          const toneClasses = {
            cyan: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200",
            amber: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
            indigo: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200",
            emerald: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
            violet: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
          };
          return (
            <div
              key={card.label}
              className={`group min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-4 dark:border-slate-800 dark:bg-slate-900 ${
                card.label === "Recent badges" ? "col-span-2 sm:col-span-1" : ""
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${toneClasses[card.tone]}`}
                >
                  <Icon aria-hidden="true" />
                </span>
                <p className="text-xs font-semibold leading-tight text-slate-600 sm:text-sm dark:text-slate-300">
                  {card.label}
                </p>
              </div>
              <p className="mt-4 text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">
                {card.value}
              </p>
              <p className="mt-1.5 min-h-10 text-xs leading-5 text-slate-600 sm:text-sm dark:text-slate-300">
                {card.detail}
              </p>
            </div>
          );
        })}
      </section>
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-700 dark:text-indigo-300">
              On your calendar
            </p>
            <h2 className="mt-1 text-xl font-bold">Upcoming activity</h2>
          </div>
          <Link
            to="/academy/live"
            className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-cyan-300 hover:bg-cyan-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Open live classroom
          </Link>
        </div>

        {overview?.schedules?.[0] ? (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-cyan-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:from-indigo-950/40 dark:to-cyan-950/30">
            <div>
              <p className="font-bold">{overview.schedules[0].title}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {new Date(overview.schedules[0].starts_at).toLocaleString()}
              </p>
            </div>
            {overview.schedules[0].activity_type === "live_class" &&
              overview.schedules[0].description?.startsWith(
                "https://meet.google.com/",
              ) && (
                <a
                  className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-indigo-700 px-4 text-sm font-bold text-white transition hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                  href={overview.schedules[0].description}
                  target="_blank"
                  rel="noreferrer"
                >
                  Join live class
                </a>
              )}
          </div>
        ) : (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-300 px-4 py-5 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
            No scheduled activities yet. Your next lesson is ready whenever you are.
          </p>
        )}
      </section>
      {hasCourse && (
        <section className="rounded-3xl border border-cyan-200 bg-gradient-to-br from-cyan-50 via-white to-indigo-50 p-6 shadow-sm dark:border-cyan-900 dark:from-cyan-950/50 dark:via-slate-900 dark:to-indigo-950/40">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-700 dark:text-cyan-300">
            {resumeLesson ? "Next step in your journey" : "Your next milestone"}
          </p>

          {resumeLesson ? (
            <>
              <h2 className="mt-2 text-xl font-bold">{resumeLesson.title}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Week {resumeLesson.week_number}
                {home?.totalCount
                  ? ` · ${home.completedCount} of ${home.totalCount} topics complete`
                  : ""}
              </p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {home?.continueLesson
                  ? "You had already started this one. Pick it up where you left off."
                  : "This is the next topic unlocked for you."}
              </p>
            </>
          ) : (
            <>
              <h2 className="mt-2 text-xl font-bold">
                {home?.totalCount
                  ? "You have completed every released topic"
                  : "Nothing is unlocked yet"}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {home?.totalCount
                  ? `All ${home.totalCount} topics are done. New topics appear here as soon as your teacher publishes them.`
                  : "Your teacher has not released any topics for this course yet."}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  className="button-secondary inline-flex"
                  to="/academy/notifications"
                >
                  Check notifications
                </Link>
              </div>
            </>
          )}
        </section>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center">
          <div>
            <p className="text-sm font-semibold text-cyan-700 dark:text-cyan-300">
              Your quest board
            </p>
            <h2 className="mt-1 text-xl font-bold">Tasks to tackle</h2>
          </div>
          <Link
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-700 transition hover:bg-amber-100 hover:text-amber-900 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-amber-950 dark:hover:text-amber-200 sm:w-auto"
            to="/academy/assignments"
          >
            Quest board
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {dashboardAssignments.map((assignment) => {
            const assignmentId = assignment.assignment_id ?? assignment.id;
            const dueSoonTask = dueSoonIds.has(assignmentId);
            return (
              <Link
                key={assignmentId}
                to={`/academy/assignments/${assignmentId}`}
                className="group min-w-0 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-amber-400 hover:bg-amber-50/60 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-amber-950/20"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold">{assignment.title}</p>
                  {dueSoonTask && (
                    <span className="shrink-0 rounded-full bg-amber-200 px-2.5 py-1 text-xs font-bold text-amber-950 dark:bg-amber-900 dark:text-amber-100">
                      Due soon
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  {assignment.due_at
                    ? `Due ${new Date(assignment.due_at).toLocaleDateString()}`
                    : "No due date"}
                </p>
              </Link>
            );
          })}
          {!dashboardAssignments.length && (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              No tasks waiting. You’re all caught up!
            </p>
          )}
        </div>
      </section>
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center">
          <div>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Achievements
            </p>
            <h2 className="mt-1 text-xl font-bold">Earned badges</h2>
          </div>
          <span className="shrink-0 text-sm text-slate-600 dark:text-slate-300">
            {overview?.badges?.length ?? 0} earned
          </span>
        </div>
        {overview?.badges?.length ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {overview.badges.map((badge) => (
              <div
                key={`${badge.academy_badges?.name}-${badge.awarded_at}`}
                className="rounded-lg border border-slate-200 p-4 dark:border-slate-800"
              >
                <p className="font-semibold">{badge.academy_badges?.name}</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {badge.academy_badges?.description}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
            Complete meaningful learning activities to earn your first badge.
          </p>
        )}
      </section>
    </div>
  );
}
