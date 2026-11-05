import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiActivity,
  FiArrowUpRight,
  FiBookOpen,
  FiFileText,
  FiInbox,
  FiUsers,
} from "react-icons/fi";
import { getTeacherDashboard } from "../lib/academyTeacher";
import { friendlyError } from "../lib/utils";
import ProgressBar from "../components/academy/ProgressBar";
import AnnouncementComposer from "../components/academy/AnnouncementComposer";
import Gradebook from "../components/academy/Gradebook";
import { useAutoRefresh } from "../hooks/useAutoRefresh";
import RefreshControl from "../components/academy/RefreshControl";
import AcademyLeaderboardAudit from "../components/academy/AcademyLeaderboardAudit";
import { SkeletonStatCards } from "../components/ui/Skeleton";

const TABS = [
  { id: "today", label: "Today" },
  { id: "gradebook", label: "Gradebook" },
  { id: "announce", label: "Announce" },
];

export default function AcademyTeacherDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("today");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (background = false) => {
    if (background) setBusy(true);
    const { data: result, error: failure } = await getTeacherDashboard();
    setBusy(false);
    if (failure) {
      // A failed background poll should not replace what the teacher is reading.
      if (!background) {
        setError(friendlyError(failure, "Could not load the dashboard."));
      }
      return;
    }
    setData(result);
    setUpdatedAt(Date.now());
    setError("");
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Polls slowly, and deliberately does not refresh when the teacher comes back
  // to the tab. Grading moves fast, but so does getting distracted, and
  // replacing the page the moment they alt-tab is worse than being a minute
  // behind. RefreshControl gives them the choice.
  useAutoRefresh(load);

  const totals = data?.totals ?? {};
  const grading = data?.needsGrading ?? [];
  const due = data?.dueThisWeek ?? [];
  const inactive = data?.inactiveStudents ?? [];
  const completion = data?.completion ?? [];

  return (
    <div className="space-y-6 sm:space-y-7">
      <header className="always-dark relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-cyan-950 p-4 text-white shadow-xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[30px] border-cyan-200/10 sm:h-80 sm:w-80"
        />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center rounded-full border border-cyan-100/15 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-cyan-100">
              Teacher workspace
            </p>
            <RefreshControl onRefresh={() => load(false)} busy={busy} updatedAt={updatedAt} onDark />
          </div>
          <div className="mt-5 flex flex-col justify-between gap-5 2xl:flex-row 2xl:items-end">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Your teaching, at a glance
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                See what needs attention, support learners, and keep your
                classes moving forward.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/academy/teacher/leaderboard"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-cyan-100/30 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-100 sm:w-auto"
              >
                Leaderboard audit
                <FiArrowUpRight aria-hidden="true" />
              </Link>
              <Link
                to="/academy/admin/submissions"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-100 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:w-auto"
              >
                <FiInbox aria-hidden="true" />
                Open grading inbox
                <FiArrowUpRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      ) : null}

      {data === null ? (
        <div role="status" aria-busy="true" aria-label="Loading teacher dashboard">
          <SkeletonStatCards count={4} />
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            Loading your teaching data. This can take a moment on a slow connection.
          </p>
        </div>
      ) : (
        <dl className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 2xl:grid-cols-4">
          <Stat label="Students" value={totals.students} Icon={FiUsers} detail="In your teaching scope" />
          <Stat label="Courses" value={totals.courses} Icon={FiBookOpen} detail="Learning paths" />
          <Stat label="Topics" value={totals.lessons} Icon={FiActivity} detail="Across your courses" />
          <Stat label="Submissions" value={totals.submissions} Icon={FiFileText} detail="Student work submitted" />
        </dl>
      )}

      <AcademyLeaderboardAudit />

      <nav
        aria-label="Teacher dashboard sections"
        className="inline-flex max-w-full flex-wrap gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1.5 dark:border-slate-800 dark:bg-slate-900"
      >
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setTab(entry.id)}
            aria-current={tab === entry.id ? "page" : undefined}
            className={`min-h-10 rounded-xl px-4 text-sm font-semibold transition ${
              tab === entry.id
                ? "bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white"
                : "text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {entry.label}
          </button>
        ))}
      </nav>

      {tab === "today" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Waiting to be graded"
            action={
              grading.length ? (
                <Link className="text-sm font-semibold" to="/academy/admin/submissions">
                  Open the inbox
                </Link>
              ) : null
            }
          >
            {!grading.length ? (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Nothing waiting. Good place to be.
              </p>
            ) : (
              <ul className="space-y-2">
                {grading.map((item) => (
                  <li
                    key={item.submission_id}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm transition hover:border-cyan-300 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-cyan-900"
                  >
                    <span className="font-semibold">{item.assignment_title}</span>
                    <span className="block text-slate-600 dark:text-slate-300">
                      {item.student_name} · {reviewLabel(item.review_state)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Due in the next seven days">
            {!due.length ? (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No deadlines this week.
              </p>
            ) : (
              <ul className="space-y-2">
                {due.map((item) => (
                  <li
                    key={item.assignment_id}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-indigo-900"
                  >
                    <span className="font-semibold">{item.title}</span>
                    <span className="block text-slate-600 dark:text-slate-300">
                      due {new Date(item.due_at).toLocaleString()} ·{" "}
                      {item.submissions} submitted
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Gone quiet">
            {!inactive.length ? (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Everyone has been active recently.
              </p>
            ) : (
              <ul className="space-y-2">
                {inactive.map((item) => (
                  <li
                    key={item.student_id}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm transition hover:border-amber-300 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-amber-900"
                  >
                    <span className="font-semibold">{item.name}</span>
                    <span className="block text-slate-600 dark:text-slate-300">
                      {item.course_title} · quiet for {item.days_quiet} days
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Completion by course">
            <ul className="space-y-3">
              {completion.map((item) => (
                <li key={item.course_id}>
                  <p className="text-sm font-semibold">
                    {item.course_title}{" "}
                    <span className="font-normal text-slate-500">
                      {item.completed} of {item.total} topics, {item.students}{" "}
                      students
                    </span>
                  </p>
                  <ProgressBar
                    value={item.total ? (item.completed / item.total) * 100 : 0}
                    label={`${item.course_title} completion`}
                  />
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      ) : null}

      {tab === "gradebook" ? <Gradebook /> : null}
      {tab === "announce" ? <AnnouncementComposer onSent={load} /> : null}
    </div>
  );
}

function Stat({ label, value, Icon, detail }) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          {label}
        </dt>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-50 text-lg text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200">
          <Icon aria-hidden="true" />
        </span>
      </div>
      <dd className="mt-4 text-3xl font-extrabold tracking-tight tabular-nums">
        {value ?? 0}
      </dd>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</p>
    </div>
  );
}

function Panel({ title, action, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold sm:text-lg">{title}</h2>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function reviewLabel(state) {
  if (state === "reviewed") return "reviewed, not published";
  if (state === "in_review") return "being reviewed";
  return "waiting";
}
