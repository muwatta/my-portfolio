import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAcademyAssignments, getActiveCourseForStudent } from "../lib/academy";
import { fetchWithOfflineFallback } from "../lib/academyOffline";
import { OFFLINE_STORES } from "../lib/offlineStore";
import { useAcademyAuth } from "../hooks/useAcademyAuth";
import AcademyConnectionState from "../components/academy/AcademyConnectionState";
import { useNetworkStatus } from "../hooks/useNetworkStatus";

export default function AcademyAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [state, setState] = useState("loading");
  const [offline, setOffline] = useState(false);
  const { user } = useAcademyAuth();
  const network = useNetworkStatus();
  const [reloadToken, setReloadToken] = useState(0);
  const displayedAssignments = [
    ...new Map(assignments.map((assignment) => [assignment.id, assignment])).values(),
  ];

  useEffect(() => {
    if (!user?.id) return;
    getActiveCourseForStudent(user.id)
      .then((course) =>
        fetchWithOfflineFallback({
          userId: user.id,
          store: OFFLINE_STORES.assignments,
          id: `course:${course?.id ?? "none"}`,
          fetcher: () => getAcademyAssignments(user.id),
        }),
      )
      .then(({ data, error, configured, offline: isOffline }) => {
        setOffline(Boolean(isOffline));
        setAssignments(data ?? []);
        setState(error ? "error" : configured ? "ready" : "unconfigured");
      })
      .catch(() => {
        setAssignments([]);
        setState("error");
      });
  }, [user?.id, reloadToken]);

  useEffect(() => {
    const hasUnmarkedSubmission = assignments.some(
      (assignment) =>
        assignment.attempts_used > 0 &&
        assignment.latest_submission_status !== "graded",
    );
    if (!network.online || !hasUnmarkedSubmission) return undefined;
    const timer = window.setTimeout(
      () => setReloadToken((value) => value + 1),
      15_000,
    );
    return () => window.clearTimeout(timer);
  }, [assignments, network.online]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">
          Your work
        </p>
        <h1 className="mt-2 text-3xl font-bold">Assignments</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          Only assignments targeted to you or one of your classes appear here.
        </p>
      </header>
      {offline && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Offline learning mode. Downloaded assignment briefs are available on this device.
        </p>
      )}
      {state === "loading" && (
        <AcademyConnectionState loading title="" description="" showChallenge={false} />
      )}
      {state === "unconfigured" && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Connect Supabase to load assignments.
        </p>
      )}
      {state === "error" && (
        <p
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700"
        >
          Assignments could not be loaded.
        </p>
      )}
      {state === "ready" && assignments.length === 0 && (
        <AcademyConnectionState
          online={network.online}
          slow={network.slow}
          title={
            network.online
              ? "No assignments yet"
              : "Assignments are not downloaded"
          }
          description={
            network.online
              ? "No assignments have been published for your course yet. Keep building your skills with lessons and practice."
              : "Reconnect once to download your assignments. Your saved lessons remain available offline."
          }
          onRetry={
            network.online
              ? undefined
              : () => setReloadToken((value) => value + 1)
          }
        >
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/academy/lessons"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              Review lessons
            </Link>
            <Link
              to="/academy/practice"
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:text-amber-100 dark:hover:bg-amber-900/40"
            >
              Open practice
            </Link>
          </div>
        </AcademyConnectionState>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {displayedAssignments.map((assignment) => (
          <Link
            key={assignment.id}
            to={`/academy/assignments/${assignment.id}`}
            className={`rounded-xl border bg-white p-5 hover:border-blue-400 dark:bg-slate-900 ${
              assignment.locked
                ? "border-slate-200 opacity-75 dark:border-slate-800"
                : "border-slate-200 dark:border-slate-800"
            }`}
          >
            <p className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
              <span>
                {assignment.week_number
                  ? `Week ${assignment.week_number} · `
                  : ""}
                {assignment.points} points
              </span>
              {assignment.locked && (
                <span className="text-amber-700 dark:text-amber-300">
                  Submit the previous week to unlock
                </span>
              )}
              {assignment.completed_mark != null &&
                assignment.latest_submission_mark != null && (
                <span className="text-emerald-700 dark:text-emerald-300">
                  Marked · Best mark {assignment.completed_mark}/100
                </span>
              )}
              {assignment.latest_submission_mark != null &&
                assignment.latest_submission_mark !== assignment.completed_mark && (
                  <span className="text-slate-600 dark:text-slate-300">
                    Latest mark {assignment.latest_submission_mark}/100
                  </span>
                )}
            </p>
            <h2 className="mt-2 text-lg font-bold">{assignment.title}</h2>
            {assignment.latest_submission_mark != null && (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Your latest submission is marked. Reopen this assignment to
                review it or submit again.
              </p>
            )}
            {assignment.attempts_used > 0 &&
              assignment.latest_submission_mark == null && (
              <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">
                {assignment.latest_submission_status === "grading"
                  ? `Latest submission · attempt ${assignment.attempts_used} · automatic grading in progress`
                  : `Latest submission · attempt ${assignment.attempts_used} · awaiting feedback (you can continue learning)`}
              </p>
            )}
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {assignment.due_at
                ? `Due ${new Date(assignment.due_at).toLocaleDateString()}`
                : "No due date"}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
