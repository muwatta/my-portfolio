import { useEffect, useMemo, useState } from "react";
import { getAcademyTeacherAnalytics } from "../lib/academy";

const getMetric = (value) => {
  const metric = Number(value);
  return Number.isFinite(metric) ? Math.max(metric, 0) : 0;
};

const formatLearningTime = (seconds) => {
  const value = getMetric(seconds);
  if (value === 0) return "Not recorded";
  if (value < 60) return "Under 1 min";

  const totalMinutes = Math.floor(value / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
};

export default function AcademyTeacherAnalytics() {
  const [data, setData] = useState({ students: [], submissions: 0 });
  const [state, setState] = useState("loading");
  const [sortBy, setSortBy] = useState("completedLessons");
  useEffect(() => {
    getAcademyTeacherAnalytics().then(({ data: result, error }) => {
      setData(result ?? { students: [], submissions: 0 });
      setState(error ? "error" : "ready");
    });
  }, []);
  const sortedStudents = useMemo(
    () =>
      [...data.students].sort((left, right) => {
        const leftName = (left.display_name || "Unnamed student").trim();
        const rightName = (right.display_name || "Unnamed student").trim();
        const byName = leftName.localeCompare(rightName, undefined, {
          sensitivity: "base",
        });
        const byLessons =
          getMetric(right.completedLessons) -
          getMetric(left.completedLessons);
        const byLearningTime =
          getMetric(right.activity?.seconds) -
          getMetric(left.activity?.seconds);

        if (sortBy === "name") return byName;
        if (sortBy === "learningTime")
          return byLearningTime || byLessons || byName;
        if (sortBy === "lastActive") {
          const leftTime = left.activity?.lastActive
            ? new Date(left.activity.lastActive).getTime()
            : Number.NEGATIVE_INFINITY;
          const rightTime = right.activity?.lastActive
            ? new Date(right.activity.lastActive).getTime()
            : Number.NEGATIVE_INFINITY;
          return rightTime - leftTime || byLessons || byLearningTime || byName;
        }
        return byLessons || byLearningTime || byName;
      }),
    [data.students, sortBy],
  );
  const sortDescription = {
    completedLessons:
      "Most completed lessons first; ties use recorded learning time, then name.",
    learningTime:
      "Most recorded learning time first; ties use completed lessons, then name.",
    lastActive:
      "Most recently active students first; students with no activity appear last.",
    name: "Student name, A–Z.",
  }[sortBy];
  const activeRecently = data.students.filter((student) => {
    const lastActive = student.activity?.lastActive;
    return (
      lastActive &&
      Date.now() - new Date(lastActive).getTime() < 15 * 60 * 1000
    );
  }).length;

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-600 dark:text-cyan-300">
          Academy overview
        </p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Student analytics</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
          See who is making the most progress across courses, how much learning
          time has been recorded, and who has been active recently.
        </p>
      </header>
      {state === "loading" && <p>Loading analytics...</p>}
      {state === "error" && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          Analytics could not be loaded.
        </p>
      )}
      {state === "ready" && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:to-slate-950 sm:p-5">
              <p className="text-sm font-medium text-slate-500">Students in view</p>
              <p className="mt-2 text-3xl font-black tracking-tight text-slate-950 dark:text-white">{data.students.length}</p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-white to-emerald-50 p-4 shadow-sm dark:border-emerald-950 dark:from-slate-900 dark:to-emerald-950/40 sm:p-5">
              <p className="text-sm font-medium text-slate-500">Active in last 15 minutes</p>
              <p className="mt-2 text-3xl font-black tracking-tight text-emerald-700 dark:text-emerald-300">{activeRecently}</p>
            </div>
            <div className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-white to-cyan-50 p-4 shadow-sm dark:border-cyan-950 dark:from-slate-900 dark:to-cyan-950/40 sm:p-5">
              <p className="text-sm font-medium text-slate-500">Submissions</p>
              <p className="mt-2 text-3xl font-black tracking-tight text-cyan-700 dark:text-cyan-300">{data.submissions}</p>
            </div>
          </div>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-4 border-b border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/50 sm:flex-row sm:items-end sm:justify-between sm:p-5">
              <div>
                <h2 className="text-lg font-bold">Student performance</h2>
                <p className="mt-1 text-sm font-medium text-cyan-800 dark:text-cyan-200">
                  {sortDescription}
                </p>
                <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-500">
                  Lesson totals cover all courses. Learning time includes
                  recorded sessions only, so completed lessons may have no
                  recorded time.
                </p>
              </div>
              <label className="label w-full sm:max-w-xs">
                Order by
                <select
                  className="field mt-1"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="completedLessons">
                    Lessons completed (highest first)
                  </option>
                  <option value="learningTime">
                    Recorded learning time (highest first)
                  </option>
                  <option value="lastActive">Last active (most recent first)</option>
                  <option value="name">Student name (A–Z)</option>
                </select>
              </label>
            </div>
            <div className="space-y-3 p-3 md:hidden">
              {sortedStudents.map((student, index) => (
                <article
                  key={student.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="flex items-start gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cyan-100 text-sm font-bold text-cyan-900 dark:bg-cyan-950 dark:text-cyan-200">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold">
                        {student.display_name || "Unnamed student"}
                      </h3>
                  <p className="mt-1 text-sm text-cyan-800 dark:text-cyan-200">
                    {student.academy_courses?.title || "Unassigned course"}
                  </p>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {student.academy_schools?.name || "School not recorded"}
                      </p>
                    </div>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs text-slate-500">
                        Lessons complete (all courses)
                      </dt>
                      <dd className="mt-1 font-semibold">
                        {getMetric(student.completedLessons)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">
                        Recorded learning time
                      </dt>
                      <dd className="mt-1 font-semibold">
                        {formatLearningTime(student.activity?.seconds)}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-xs text-slate-500">Last active</dt>
                      <dd className="mt-1 font-semibold">
                        {student.activity?.lastActive
                          ? new Date(student.activity.lastActive).toLocaleString()
                          : "No recorded activity"}
                      </dd>
                    </div>
                  </dl>
                </article>
              ))}
              {!sortedStudents.length && (
                <p className="p-4 text-sm text-slate-500">
                  No students are available to review.
                </p>
              )}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
                  <tr>
                    <th className="px-5 py-4">Rank</th>
                    <th className="px-5 py-4">Student</th>
                    <th className="px-5 py-4">School</th>
                    <th className="px-5 py-4">Current course</th>
                    <th className="px-5 py-4">Recorded learning time</th>
                    <th className="px-5 py-4">Lessons complete (all courses)</th>
                    <th className="px-5 py-4">Last active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sortedStudents.map((student, index) => (
                    <tr
                      key={student.id}
                      className="transition-colors hover:bg-cyan-50/50 dark:hover:bg-cyan-950/20"
                    >
                      <td className="px-5 py-4">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-cyan-100 text-xs font-bold text-cyan-900 dark:bg-cyan-950 dark:text-cyan-200">
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-semibold">
                        {student.display_name || "Unnamed student"}
                      </td>
                      <td className="px-5 py-4">
                        {student.academy_schools?.name || "Not recorded"}
                      </td>
                      <td className="px-5 py-4">
                        {student.academy_courses?.title || "Unassigned"}
                      </td>
                      <td className="px-5 py-4">
                        {formatLearningTime(student.activity?.seconds)}
                      </td>
                      <td className="px-5 py-4 font-bold text-cyan-800 dark:text-cyan-200">
                        {getMetric(student.completedLessons)}
                      </td>
                      <td className="px-5 py-4">
                        {student.activity?.lastActive
                          ? new Date(student.activity.lastActive).toLocaleString()
                          : "No activity"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
