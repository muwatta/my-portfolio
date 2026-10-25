import { useCallback, useEffect, useRef, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";
import {
  getAcademyWeeklyLeaderboardAudit,
  invalidateAcademyCache,
} from "../../lib/academy";
import { useAcademyAuth } from "../../hooks/useAcademyAuth";

function formatLearningTime(seconds = 0) {
  const totalMinutes = Math.floor(Number(seconds || 0) / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  return `${minutes}m`;
}

export default function AcademyLeaderboardAudit({
  rows: suppliedRows,
  loading: suppliedLoading,
  error: suppliedError,
}) {
  const isControlled = suppliedRows !== undefined;
  const { user } = useAcademyAuth();
  const [loadedRows, setLoadedRows] = useState([]);
  const [loadState, setLoadState] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const requestId = useRef(0);
  const rows = isControlled ? suppliedRows : loadedRows;
  const loading = isControlled ? suppliedLoading : loadState === "loading";
  const error = isControlled ? suppliedError : loadError;

  const load = useCallback(async () => {
    if (!user?.id) {
      setLoadError("Sign in with a staff account to view this audit.");
      setLoadState("error");
      return;
    }
    const currentRequest = ++requestId.current;
    invalidateAcademyCache("leaderboard:audit");
    setLoadState("loading");
    const result = await getAcademyWeeklyLeaderboardAudit(user?.id);
    if (currentRequest !== requestId.current) return;
    setLoadedRows(result.data ?? []);
    setLoadError(result.error?.message ?? "");
    setLoadState(result.error ? "error" : "ready");
  }, [user?.id]);

  useEffect(() => {
    if (isControlled) return;
    void load();
    return () => {
      requestId.current += 1;
    };
  }, [isControlled, load]);

  const period = rows[0];
  return (
    <section
      aria-labelledby="leaderboard-audit-heading"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="border-b border-slate-200 px-4 py-4 dark:border-slate-800 sm:px-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
              Staff audit view
            </p>
            <h2 id="leaderboard-audit-heading" className="mt-1 text-lg font-bold">
              All students in your access scope
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Verified points for the active leaderboard period; learning time
              is total server-recorded Academy activity.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {period?.period_starts_at && period?.period_ends_at && (
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {new Date(period.period_starts_at).toLocaleDateString()} –{" "}
                {new Date(period.period_ends_at).toLocaleDateString()}
              </p>
            )}
            {!isControlled && (
              <button
                type="button"
                onClick={() => void load()}
                disabled={loading}
                aria-label="Refresh leaderboard audit"
                className="grid h-10 w-10 place-items-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <FiRefreshCw aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
      {loading ? (
        <p role="status" className="p-5 text-sm text-slate-600 dark:text-slate-300">
          Loading leaderboard audit...
        </p>
      ) : error ? (
        <p role="alert" className="p-5 text-sm text-red-700 dark:text-red-300">
          Leaderboard audit could not be loaded. {error}
        </p>
      ) : rows.length === 0 ? (
        <p className="p-5 text-sm text-slate-600 dark:text-slate-300">
          No students are currently in your leaderboard access scope.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/70 dark:text-slate-400">
              <tr>
                <th scope="col" className="px-4 py-3">Rank</th>
                <th scope="col" className="px-4 py-3">Student</th>
                <th scope="col" className="px-4 py-3">Course</th>
                <th scope="col" className="px-4 py-3 text-right">Points</th>
                <th scope="col" className="px-4 py-3 text-right">Period time</th>
                <th scope="col" className="px-4 py-3 text-right">Total time</th>
                <th scope="col" className="px-4 py-3">Last activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row) => (
                <tr
                  key={row.student_id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <td className="px-4 py-3 font-bold tabular-nums">{row.rank}</td>
                  <th scope="row" className="px-4 py-3 font-semibold">
                    {row.display_name || "Student"}
                  </th>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.course_title || "Not enrolled"}
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums">
                    {Number(row.points ?? 0)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatLearningTime(row.period_active_seconds)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatLearningTime(row.active_seconds)}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.last_active_at
                      ? new Date(row.last_active_at).toLocaleString()
                      : "No recorded activity"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
