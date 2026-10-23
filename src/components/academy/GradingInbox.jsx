import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getGradingFilters,
  getGradingQueue,
  getSubmissionFileUrl,
  normaliseRubric,
  publishResult,
  requestAiGradeSuggestion,
  reviewStateLabel,
  reviewSubmission,
} from "../../lib/academyGrading";
import { friendlyError } from "../../lib/utils";

const STATE_FILTERS = [
  { value: "", label: "Everything" },
  { value: "unreviewed", label: "Waiting to be graded" },
  { value: "reviewed", label: "Reviewed, not published" },
  { value: "published", label: "Published" },
];

const formatSubmittedAt = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "No submission timestamp";

const comparableMark = (value) => {
  if (value == null || String(value).trim() === "") return "";
  const number = Number(value);
  return Number.isFinite(number) ? String(number) : String(value);
};

// Grade fast: j and k move through the queue, Enter saves, and the next
// submission is already loaded so a teacher can work through a class in one
// sitting without touching the mouse.
export default function GradingInbox() {
  const [queue, setQueue] = useState([]);
  const [filters, setFilters] = useState({ courses: [], topics: [], students: [] });
  const [active, setActive] = useState({ courseId: "", topicId: "", studentId: "", reviewState: "" });
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [rubricMarks, setRubricMarks] = useState({});
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [fileUrl, setFileUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [publishConfirm, setPublishConfirm] = useState(false);

  const current = queue[index] ?? null;
  const rubric = useMemo(() => normaliseRubric(current?.rubric), [current]);
  const maximum = Number(current?.max_score ?? 100);
  const numericScore = score.trim() ? Number(score) : Number.NaN;
  const scoreIsValid =
    Number.isFinite(numericScore) && numericScore >= 0 && numericScore <= maximum;
  const rubricSummary = useMemo(() => {
    if (!rubric.length) return { total: 0, completed: 0, valid: true };
    let total = 0;
    let completed = 0;
    let valid = true;
    for (const criterion of rubric) {
      const raw = rubricMarks[criterion.criterion];
      if (raw === "" || raw == null) continue;
      const mark = Number(raw);
      if (
        !Number.isFinite(mark) ||
        mark < 0 ||
        (criterion.max != null && mark > Number(criterion.max))
      ) {
        valid = false;
        continue;
      }
      completed += 1;
      total += mark;
    }
    return { total, completed, valid };
  }, [rubric, rubricMarks]);
  const hasUnsavedChanges =
    Boolean(current) &&
    (comparableMark(score) !== comparableMark(current.teacher_score) ||
      feedback !== (current.teacher_feedback ?? "") ||
      rubric.some((criterion) => {
        const savedMarks = current.rubric_feedback?.criteria;
        const savedCriterion = Array.isArray(savedMarks)
          ? savedMarks.find((entry) => entry?.criterion === criterion.criterion)
          : null;
        return (
          comparableMark(rubricMarks[criterion.criterion]) !==
          comparableMark(savedCriterion?.score)
        );
      }));

  const load = useCallback(async () => {
    const [inbox, options] = await Promise.all([
      getGradingQueue({
        courseId: active.courseId,
        topicId: active.topicId,
        studentId: active.studentId,
        reviewState: active.reviewState,
      }),
      getGradingFilters(),
    ]);
    const nextQueue = inbox.data ?? [];
    setQueue(nextQueue);
    setIndex((value) => Math.min(value, Math.max(nextQueue.length - 1, 0)));
    setFilters(options.data ?? { courses: [], topics: [], students: [] });
    setLoading(false);
    if (inbox.error || options.error) {
      setStatus(
        friendlyError(
          inbox.error || options.error,
          inbox.error
            ? "Could not load the queue."
            : "The queue loaded, but its filters could not be refreshed.",
        ),
      );
    } else {
      setStatus("");
    }
    return inbox.error || options.error || null;
  }, [active]);

  useEffect(() => {
    load();
  }, [load]);

  // Load whatever the selected submission already has, so a teacher can carry
  // on rather than retyping a review.
  useEffect(() => {
    if (!current) return;
    setPublishConfirm(false);
    setScore(current.teacher_score ?? "");
    setFeedback(current.teacher_feedback ?? "");
    const marks = {};
    const saved = current.rubric_feedback?.criteria;
    if (Array.isArray(saved)) {
      saved.forEach((entry, position) => {
        if (entry?.criterion) marks[entry.criterion] = entry.score ?? "";
        else if (position != null) marks[position] = entry?.score ?? "";
      });
    }
    setRubricMarks(marks);
  }, [current]);

  useEffect(() => {
    let cancelled = false;
    setFileUrl("");
    if (!current?.file_path) return undefined;
    getSubmissionFileUrl(current.file_path)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setStatus(friendlyError(error, "Could not open the submitted file."));
          return;
        }
        setFileUrl(data ?? "");
      })
      .catch((error) => {
        if (!cancelled)
          setStatus(friendlyError(error, "Could not open the submitted file."));
      });
    return () => {
      cancelled = true;
    };
  }, [current?.file_path]);

  const suggestGrade = useCallback(async () => {
    if (!current) return;
    setAiBusy(true);
    setStatus("");
    try {
      const { data, error } = await requestAiGradeSuggestion(
        current.submission_id,
      );
      if (error) {
        setStatus(
          friendlyError(error, "Could not generate an AI grade suggestion."),
        );
        return;
      }
      setScore(String(data.score));
      setFeedback(data.feedback);
      setStatus(
        `AI suggested ${data.score}/${current.max_score ?? 100}. Review the suggestion, then save and publish it when ready.`,
      );
    } catch (error) {
      setStatus(
        friendlyError(error, "Could not generate an AI grade suggestion."),
      );
    } finally {
      setAiBusy(false);
    }
  }, [current]);

  const move = useCallback(
    (delta) => {
      if (!queue.length) return;
      setIndex((value) => Math.min(Math.max(value + delta, 0), queue.length - 1));
    },
    [queue.length],
  );

  const save = useCallback(async () => {
    if (!current) return;
    const maximum = Number(current.max_score ?? 100);
    const numericScore = String(score).trim() ? Number(score) : Number.NaN;
    if (
      !Number.isFinite(numericScore) ||
      numericScore < 0 ||
      numericScore > maximum
    ) {
      setStatus(`Enter a mark from 0 to ${maximum}.`);
      return;
    }
    setBusy(true);
    const { error } = await reviewSubmission({
      submissionId: current.submission_id,
      score,
      feedback,
      rubricFeedback: rubric.length
        ? {
            criteria: rubric.map((criterion) => ({
              criterion: criterion.criterion,
              max: criterion.max,
              score: rubricMarks[criterion.criterion] ?? "",
            })),
          }
        : null,
    });
    setBusy(false);
    if (error) {
      setStatus(friendlyError(error, "Could not save this review."));
      return;
    }
    const reloadError = await load();
    setStatus(
      reloadError
        ? `Review saved privately, but the queue could not refresh: ${friendlyError(reloadError, "try refreshing the page.")}`
        : "Review saved privately. Publish it when you are ready for the student to see it.",
    );
  }, [current, score, feedback, rubric, rubricMarks, load]);

  const publish = useCallback(async () => {
    if (!current) return;
    setBusy(true);
    const { error } = await publishResult(current.submission_id);
    setBusy(false);
    setPublishConfirm(false);
    if (error) {
      setStatus(friendlyError(error, "Could not publish this mark."));
      return;
    }
    const reloadError = await load();
    setStatus(
      reloadError
        ? `Published, but the queue could not refresh: ${friendlyError(reloadError, "try refreshing the page.")}`
        : "Published. The student has been notified.",
    );
  }, [current, load]);

  // Keyboard grading. Ignored while typing so a teacher can write feedback
  // without the queue jumping underneath them.
  useEffect(() => {
    function onKeyDown(event) {
      const tag = event.target?.tagName;
      const interactive = [
        "INPUT",
        "TEXTAREA",
        "SELECT",
        "BUTTON",
        "A",
        "SUMMARY",
      ].includes(tag);
      if (interactive || event.target?.isContentEditable || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "j" || event.key === "ArrowDown") {
        event.preventDefault();
        move(1);
      }
      if (event.key === "k" || event.key === "ArrowUp") {
        event.preventDefault();
        move(-1);
      }
      if (event.key === "Enter" && !busy) {
        event.preventDefault();
        save();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [move, save, busy]);

  const topicOptions = filters.topics.filter(
    (topic) => !active.courseId || topic.academy_weeks?.academy_courses?.id === active.courseId,
  );
  const queuePosition = current ? `${index + 1} of ${queue.length}` : "0 submissions";
  const scorePercentage = scoreIsValid && maximum > 0
    ? Math.round((numericScore / maximum) * 100)
    : 0;

  if (loading) {
    return <p className="text-sm text-slate-600 dark:text-slate-300">Loading the queue</p>;
  }

  return (
    <div className="space-y-5">
      <section
        aria-label="Grading queue filters"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
      >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Find submissions
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Narrow the queue by course, lesson, learner, or review status.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {queue.length} {queue.length === 1 ? "submission" : "submissions"}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="label">
          Course
          <select
            className="field"
            value={active.courseId}
            onChange={(event) => {
              setActive((value) => ({ ...value, courseId: event.target.value, topicId: "" }));
              setIndex(0);
            }}
          >
            <option value="">All courses</option>
            {filters.courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>

        <label className="label">
          Topic
          <select
            className="field"
            value={active.topicId}
            onChange={(event) => {
              setActive((value) => ({ ...value, topicId: event.target.value }));
              setIndex(0);
            }}
          >
            <option value="">All topics</option>
            {topicOptions.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.title}
              </option>
            ))}
          </select>
        </label>

        <label className="label">
          Student
          <select
            className="field"
            value={active.studentId}
            onChange={(event) => {
              setActive((value) => ({ ...value, studentId: event.target.value }));
              setIndex(0);
            }}
          >
            <option value="">All students</option>
            {filters.students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.display_name || student.id}
              </option>
            ))}
          </select>
        </label>

      </div>

      <div className="mt-4 flex flex-col gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by grading status">
          {STATE_FILTERS.map((option) => {
            const selected = active.reviewState === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setActive((value) => ({ ...value, reviewState: option.value }));
                  setIndex(0);
                }}
                className={`min-h-10 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  selected
                    ? "border-blue-700 bg-blue-700 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <div className="flex min-w-0 flex-col gap-3 border-t border-slate-100 pt-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {queuePosition}
            {current && (
              <span className="ml-2 font-normal text-slate-500">
                · {reviewStateLabel(current.review_state)}
              </span>
            )}
          </p>
          <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
          <button
            type="button"
            aria-label="Previous submission"
            className="button-secondary min-h-11 min-w-0 flex-1 whitespace-normal px-3 leading-tight sm:flex-none"
            onClick={() => move(-1)}
            disabled={index === 0}
          >
            ← Previous
          </button>
          <button
            type="button"
            aria-label="Next submission"
            className="button-secondary min-h-11 min-w-0 flex-1 whitespace-normal px-3 leading-tight sm:flex-none"
            onClick={() => move(1)}
            disabled={index >= queue.length - 1}
          >
            Next →
          </button>
          <p className="hidden text-xs text-slate-500 dark:text-slate-400 lg:block">
            J / K to move · Enter to save
          </p>
          </div>
        </div>
      </div>
      </section>

      {status ? (
        <p role="status" className="rounded-lg border border-cyan-300 bg-cyan-50 p-3 text-sm text-cyan-900 dark:border-cyan-900 dark:bg-cyan-950/40 dark:text-cyan-100">
          {status}
        </p>
      ) : null}

      {!current ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-2xl text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" aria-hidden="true">
            ✓
          </span>
          <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
            {active.reviewState === "unreviewed"
              ? "You're all caught up"
              : "No submissions in this queue"}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Try another status or clear a filter to see more work.
          </p>
        </section>
      ) : (
        <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]">
          <section className="min-w-0 space-y-4">
            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/50 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-300">
                    Submission {queuePosition}
                  </p>
                  <h2 className="mt-1 break-words text-xl font-bold">
                    {current.assignment_title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {current.student_name}
                    </span>
                    {current.student_email ? ` · ${current.student_email}` : ""}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {reviewStateLabel(current.review_state)}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Attempt {current.attempt_number} of {current.attempts_count}
                </span>
                <span>{formatSubmittedAt(current.submitted_at)}</span>
                {current.course_title && <span>{current.course_title}</span>}
                {current.lesson_title && <span>{current.lesson_title}</span>}
              </div>
              </div>

              <div className="space-y-4 p-4 sm:p-5">
              {current.client_ran_tests ? (
                <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                  Their browser reported {current.client_passed} of{" "}
                  {current.client_total} tests passing. The server did not run
                  this, so treat it as a hint, not a mark.
                </p>
              ) : null}

              {current.grading_error ? (
                <p className="mt-3 text-sm text-red-600 dark:text-red-400">
                  Automated grading reported: {current.grading_error}
                </p>
              ) : null}

              {current.source_code ? (
                <details className="group overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                  <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 bg-slate-50 px-4 text-sm font-semibold text-slate-800 dark:bg-slate-950/50 dark:text-slate-100">
                    <span>Submitted code</span>
                    <span className="text-xs font-medium text-slate-500 group-open:hidden">
                      Show
                    </span>
                    <span className="hidden text-xs font-medium text-slate-500 group-open:inline">
                      Hide
                    </span>
                  </summary>
                  <pre className="max-h-[32rem] overflow-auto border-t border-slate-200 bg-slate-950 p-4 text-xs leading-6 text-slate-100 dark:border-slate-800">
                    {current.source_code}
                  </pre>
                </details>
              ) : null}
              {current.original_filename ? (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  <span>
                    Uploaded {current.original_filename}
                    {current.file_size_bytes
                      ? ` (${Math.round(current.file_size_bytes / 1024)} KB)`
                      : ""}
                    .
                  </span>
                  {fileUrl ? (
                    <a
                      className="font-semibold text-blue-600 underline dark:text-blue-400"
                      href={fileUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open submitted file
                    </a>
                  ) : current.file_path ? (
                    <span aria-live="polite">Preparing secure file link…</span>
                  ) : null}
                </div>
              ) : null}
              </div>
            </div>

            {rubric.length > 0 ? (
              <fieldset className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                <legend className="px-2 text-sm font-bold">
                  Score against the rubric
                </legend>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rubric.map((criterion) => (
                    <li
                      key={criterion.criterion}
                      className="grid gap-3 py-3 first:pt-1 last:pb-1 sm:grid-cols-[1fr_8rem] sm:items-center"
                    >
                      <label
                        className="text-sm"
                        htmlFor={`rubric-${current.submission_id}-${criterion.criterion}`}
                      >
                        {criterion.criterion}
                        {criterion.max ? (
                          <span className="block text-xs text-slate-500">
                            out of {criterion.max}
                          </span>
                        ) : null}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id={`rubric-${current.submission_id}-${criterion.criterion}`}
                          className="field text-right tabular-nums"
                          type="number"
                          min={0}
                          max={criterion.max ?? undefined}
                          step="0.5"
                          inputMode="decimal"
                          value={rubricMarks[criterion.criterion] ?? ""}
                          onChange={(event) =>
                            setRubricMarks((value) => ({
                              ...value,
                              [criterion.criterion]: event.target.value,
                            }))
                          }
                        />
                        {criterion.max != null && (
                          <span className="shrink-0 text-sm text-slate-500">
                            / {criterion.max}
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Rubric total{" "}
                    <strong className="text-slate-950 dark:text-white">
                      {rubricSummary.total}
                    </strong>
                    {` · ${rubricSummary.completed}/${rubric.length} scored`}
                  </p>
                  <button
                    className="button-secondary min-h-10"
                    type="button"
                    disabled={
                      !rubricSummary.valid ||
                      rubricSummary.completed !== rubric.length ||
                      rubricSummary.total > maximum
                    }
                    onClick={() => setScore(String(rubricSummary.total))}
                  >
                    Use rubric total
                  </button>
                </div>
                {rubricSummary.total > maximum && (
                  <p role="alert" className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                    Rubric points exceed the assignment maximum of {maximum}.
                  </p>
                )}
              </fieldset>
            ) : null}
          </section>

          <section className="min-w-0 rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white p-4 shadow-sm dark:border-blue-900 dark:from-blue-950/50 dark:to-slate-900 sm:sticky sm:top-4 sm:p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                Manual grading
              </p>
              <h2 className="mt-1 text-lg font-bold">Your mark and feedback</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Review the work and enter your own mark. Saving keeps it private;
                publishing makes it visible to the student.
              </p>
            </div>

            <div className="mt-5 space-y-4">
              {hasUnsavedChanges && (
                <p
                  role="status"
                  className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
                >
                  Unsaved changes. Save your review before moving on or
                  publishing.
                </p>
              )}
              <label className="label block">
                <span className="flex items-center justify-between gap-3">
                  <span>Final mark</span>
                  {scoreIsValid && (
                    <span className="text-sm font-bold tabular-nums text-blue-800 dark:text-blue-200">
                      {scorePercentage}%
                    </span>
                  )}
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    className="field text-lg font-bold tabular-nums"
                    type="number"
                    min={0}
                    max={maximum}
                    step="0.5"
                    inputMode="decimal"
                    value={score}
                    onChange={(event) => setScore(event.target.value)}
                    aria-describedby="manual-mark-range"
                  />
                  <span className="shrink-0 text-sm text-slate-500">
                    / {current.max_score ?? 100}
                  </span>
                </div>
                <div
                  className="mt-3 h-2 overflow-hidden rounded-full bg-blue-100 dark:bg-slate-800"
                  role="progressbar"
                  aria-label="Final mark percentage"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={scorePercentage}
                >
                  <div
                    className="h-full rounded-full bg-blue-600 transition-[width] dark:bg-cyan-400"
                    style={{ width: `${scorePercentage}%` }}
                  />
                </div>
                <span
                  id="manual-mark-range"
                  className="mt-1 block text-xs font-normal text-slate-500"
                >
                  Enter a mark from 0 to {current.max_score ?? 100}.
                </span>
              </label>

              <label className="label block">
                Feedback for the student
                <textarea
                  className="field mt-1 min-h-36"
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  placeholder="Say what went well and what to try next."
                />
              </label>
              <div className="flex flex-wrap gap-2" aria-label="Quick mark presets">
                {[0, 0.5, 0.75, 1].map((fraction) => {
                  const preset = Math.round(maximum * fraction * 2) / 2;
                  return (
                    <button
                      key={fraction}
                      type="button"
                      className="min-h-9 rounded-lg border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-900 hover:bg-blue-50 dark:border-blue-900 dark:bg-slate-900 dark:text-blue-200 dark:hover:bg-slate-800"
                      onClick={() => setScore(String(preset))}
                    >
                      {fraction === 0 ? "0" : `${Math.round(fraction * 100)}%`} · {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 grid gap-3">
              <button
                type="button"
                className="button-primary w-full whitespace-normal break-words leading-tight"
                onClick={save}
                disabled={busy || !scoreIsValid || !rubricSummary.valid}
              >
                {busy ? "Saving manual review…" : "Save manual review"}
              </button>
              {!publishConfirm ? (
                <button
                  type="button"
                  className="button-secondary w-full whitespace-normal break-words leading-tight"
                  onClick={() => setPublishConfirm(true)}
                  disabled={
                    busy ||
                    hasUnsavedChanges ||
                    !["reviewed", "published"].includes(current.review_state)
                  }
                  title={
                    current.review_state === "reviewed" || current.review_state === "published"
                      ? undefined
                      : "Save a review before publishing"
                  }
                >
                  Publish mark and feedback
                </button>
              ) : (
                <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/40">
                  <p className="text-sm font-medium text-amber-950 dark:text-amber-100">
                    Publish {score}/{maximum} for {current.student_name}? The
                    learner will be able to see this mark and feedback.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      className="button-primary min-h-11 whitespace-normal px-3 leading-tight"
                      onClick={publish}
                      disabled={busy}
                    >
                      {busy ? "Publishing…" : "Confirm publish"}
                    </button>
                    <button
                      type="button"
                      className="button-secondary min-h-11 whitespace-normal px-3 leading-tight"
                      onClick={() => setPublishConfirm(false)}
                      disabled={busy}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              <button
                type="button"
                className="button-secondary w-full whitespace-normal break-words leading-tight"
                onClick={suggestGrade}
                disabled={busy || aiBusy}
              >
                {aiBusy ? "Generating AI suggestion…" : "Get optional AI suggestion"}
              </button>
            </div>
            {!scoreIsValid && score !== "" && (
              <p role="alert" className="mt-3 text-sm font-medium text-rose-700 dark:text-rose-300">
                Enter a mark from 0 to {maximum}.
              </p>
            )}
            {rubric.length > 0 && !rubricSummary.valid && (
              <p role="alert" className="mt-2 text-sm font-medium text-rose-700 dark:text-rose-300">
                Check rubric marks; each must be within its criterion maximum.
              </p>
            )}
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              AI suggestions are optional. You control the final mark and when
              it is shared.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
