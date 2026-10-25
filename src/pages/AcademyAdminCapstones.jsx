import { useCallback, useEffect, useState } from "react";
import { FiAward, FiExternalLink, FiRefreshCw } from "react-icons/fi";
import {
  getAcademyCourseCapstoneReviewQueue,
  gradeAcademyCourseCapstone,
} from "../lib/academy";

function CapstoneReview({ submission, onGraded }) {
  const [score, setScore] = useState(submission.score ?? "");
  const [feedback, setFeedback] = useState(submission.feedback ?? "");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function handleGrade(event) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    const result = await gradeAcademyCourseCapstone({
      submissionId: submission.submission_id,
      score,
      feedback,
    });
    setBusy(false);
    if (result.error) {
      setNotice(result.error.message || "The project mark could not be saved.");
      return;
    }
    setNotice(
      Number(score) >= 70
        ? "Grade saved and certificate issued."
        : "Grade saved. The student can revise and resubmit for another review.",
    );
    await onGraded();
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-700 dark:text-cyan-300">
            {submission.course_title}
          </p>
          <h2 className="mt-1 text-xl font-extrabold">{submission.project_title}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {submission.student_name || "Student"} · submitted{" "}
            {new Date(submission.submitted_at).toLocaleString()}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            submission.status === "submitted"
              ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
              : "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
          }`}
        >
          {submission.status === "submitted" ? "Awaiting grade" : "Graded"}
        </span>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div>
          <h3 className="text-sm font-bold">Project evidence</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
            {submission.project_summary}
          </p>
          {submission.artifact_url && (
            <a
              href={submission.artifact_url}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-cyan-800 underline dark:text-cyan-300"
            >
              Open project link <FiExternalLink aria-hidden="true" />
            </a>
          )}
          <details className="mt-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
            <summary className="cursor-pointer text-sm font-bold">
              Project brief and marking rubric
            </summary>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">
              {submission.project_instructions}
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {(submission.rubric ?? []).map((item) => (
                <li key={item.criterion} className="flex justify-between gap-3">
                  <span>{item.criterion}</span>
                  <strong className="shrink-0">{item.points} points</strong>
                </li>
              ))}
            </ul>
          </details>
        </div>

        <form
          onSubmit={handleGrade}
          className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
        >
          <fieldset
            disabled={busy || Boolean(submission.certificate_number)}
            className="space-y-3 disabled:opacity-60"
          >
          <h3 className="font-bold">Manual grade</h3>
          <label className="block text-sm font-semibold">
            Score out of 100
            <input
              required
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={score}
              onChange={(event) => setScore(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
          </label>
          <label className="block text-sm font-semibold">
            Feedback
            <textarea
              rows={5}
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-950"
              placeholder="Give actionable feedback and next steps."
            />
          </label>
          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
            A score of 70 or higher automatically issues a certificate.
          </p>
          <button
            type="submit"
            className="min-h-11 w-full rounded-xl bg-cyan-800 px-4 py-2 text-sm font-bold text-white hover:bg-cyan-900 disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? "Saving grade..." : "Save grade"}
          </button>
          {submission.certificate_number && (
            <p className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-xs font-bold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              <FiAward aria-hidden="true" />
              Certificate {submission.certificate_number}
            </p>
          )}
          {notice && (
            <p role={notice.includes("could not") ? "alert" : "status"} className="text-sm">
              {notice}
            </p>
          )}
          </fieldset>
          {submission.certificate_number && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              This score is locked because the certificate has been issued.
            </p>
          )}
        </form>
      </div>
    </article>
  );
}

export default function AcademyAdminCapstones() {
  const [submissions, setSubmissions] = useState([]);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("submitted");

  const load = useCallback(async () => {
    setState("loading");
    const result = await getAcademyCourseCapstoneReviewQueue();
    setSubmissions(result.data ?? []);
    setError(result.error?.message ?? "");
    setState(result.error ? "error" : "ready");
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visibleSubmissions = submissions.filter(
    (submission) => filter === "all" || submission.status === filter,
  );
  const pendingCount = submissions.filter(
    (submission) => submission.status === "submitted",
  ).length;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
              Final project grading
            </p>
            <h1 className="mt-2 text-3xl font-extrabold">Capstone review queue</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Review the project evidence against its rubric, record a score
              out of 100, and give the student clear next steps. Scores of 70+
              issue an official certificate automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold dark:border-slate-700"
          >
            <FiRefreshCw aria-hidden="true" />
            Refresh
          </button>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            {pendingCount} awaiting grade
          </span>
          <label className="ml-auto text-sm font-semibold">
            Show{" "}
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="submitted">Awaiting grade</option>
              <option value="graded">Graded</option>
              <option value="all">All projects</option>
            </select>
          </label>
        </div>
      </header>
      {state === "loading" && <p role="status">Loading final project submissions...</p>}
      {state === "error" && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
          The project review queue could not be loaded. {error}
        </p>
      )}
      {state === "ready" && visibleSubmissions.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
          <p className="font-semibold">
            {filter === "submitted"
              ? "No final projects are waiting for a grade."
              : "No projects match this filter."}
          </p>
        </div>
      )}
      <div className="space-y-4">
        {visibleSubmissions.map((submission) => (
          <CapstoneReview
            key={submission.submission_id}
            submission={submission}
            onGraded={load}
          />
        ))}
      </div>
    </div>
  );
}
