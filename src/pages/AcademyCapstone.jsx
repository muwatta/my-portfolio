import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiAward,
  FiCheckCircle,
  FiExternalLink,
  FiLock,
  FiUploadCloud,
} from "react-icons/fi";
import {
  getAcademyCourseCapstoneState,
  submitAcademyCourseCapstone,
} from "../lib/academy";
import { supabase } from "../lib/supabase";
import { useAcademyAuth } from "../hooks/useAcademyAuth";

function CapstoneCard({ courseId, courseTitle, state, onReload }) {
  const [projectTitle, setProjectTitle] = useState(
    state.submission?.project_title ?? "",
  );
  const [projectSummary, setProjectSummary] = useState(
    state.submission?.project_summary ?? "",
  );
  const [artifactUrl, setArtifactUrl] = useState(
    state.submission?.artifact_url ?? "",
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const submission = state.submission;
  const certificate = state.certificate;
  const canResubmit = state.unlocked && !certificate &&
    (!submission || (submission.status === "graded" && submission.score < 70));

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    const { error } = await submitAcademyCourseCapstone({
      courseId,
      projectTitle,
      projectSummary,
      artifactUrl,
    });
    setBusy(false);
    if (error) {
      setNotice(error.message || "Your project could not be submitted.");
      return;
    }
    setNotice("Project submitted for grading.");
    await onReload();
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-700 dark:text-cyan-300">
            {courseTitle}
          </p>
          <h2 className="mt-2 text-xl font-extrabold">
            {state.capstone?.title || "Final project"}
          </h2>
        </div>
        {state.unlocked ? (
          <FiCheckCircle aria-label="Unlocked" className="mt-1 text-xl text-emerald-600" />
        ) : (
          <FiLock aria-label="Locked" className="mt-1 text-xl text-slate-400" />
        )}
      </div>

      {!state.unlocked ? (
        <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
          Complete all {state.total_lessons} published lessons to unlock this
          final project. You have completed {state.completed_lessons} so far.
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-amber-200 dark:bg-amber-900">
            <div
              className="h-full rounded-full bg-amber-500"
              style={{
                width: `${state.total_lessons
                  ? Math.min(100, (state.completed_lessons / state.total_lessons) * 100)
                  : 0}%`,
              }}
            />
          </div>
        </div>
      ) : (
        <>
          <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
            {state.capstone?.instructions}
          </p>
          {Array.isArray(state.capstone?.rubric) && (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {state.capstone.rubric.map((item) => (
                <li
                  key={item.criterion}
                  className="flex justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800"
                >
                  <span>{item.criterion}</span>
                  <strong className="shrink-0">{item.points}/100</strong>
                </li>
              ))}
            </ul>
          )}

          {certificate ? (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
              <div className="flex items-start gap-3">
                <FiAward className="mt-1 shrink-0 text-xl text-emerald-700 dark:text-emerald-300" />
                <div>
                  <h3 className="font-bold text-emerald-950 dark:text-emerald-100">
                    Congratulations — certificate earned
                  </h3>
                  <p className="mt-1 text-sm text-emerald-900 dark:text-emerald-200">
                    {certificate.certificate_number} · Final project score{" "}
                    {certificate.score}/100
                  </p>
                  <Link
                    to="/academy/certificates"
                    className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-800"
                  >
                    View certificate <FiExternalLink aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          ) : submission?.status === "submitted" ? (
            <div className="mt-5 rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-sm text-cyan-950 dark:border-cyan-900 dark:bg-cyan-950/30 dark:text-cyan-100">
              <strong>Submitted for grading.</strong> You can resubmit after the
              reviewer returns a mark below 70.
              <p className="mt-1 text-xs">
                Submitted {new Date(submission.submitted_at).toLocaleString()}
              </p>
            </div>
          ) : submission?.status === "graded" ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
              <p className="font-bold">
                Final project score: {submission.score}/100
              </p>
              <p className="mt-1 text-sm text-amber-950 dark:text-amber-100">
                A score of 70/100 is required for an Algorise Tech Explorers certificate.
              </p>
              {submission.feedback && (
                <p className="mt-3 whitespace-pre-wrap text-sm">
                  Reviewer feedback: {submission.feedback}
                </p>
              )}
            </div>
          ) : null}

          {canResubmit && (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <label className="block text-sm font-semibold">
                Project title
                <input
                  required
                  minLength={4}
                  maxLength={120}
                  value={projectTitle}
                  onChange={(event) => setProjectTitle(event.target.value)}
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
              <label className="block text-sm font-semibold">
                Project summary and evidence
                <textarea
                  required
                  minLength={50}
                  maxLength={10000}
                  rows={6}
                  value={projectSummary}
                  onChange={(event) => setProjectSummary(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-950"
                  placeholder="Describe what you built, how it uses course concepts, and how you tested it."
                />
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  {projectSummary.length}/10,000 characters
                </span>
              </label>
              <label className="block text-sm font-semibold">
                Project link <span className="font-normal">(optional)</span>
                <input
                  type="url"
                  value={artifactUrl}
                  onChange={(event) => setArtifactUrl(event.target.value)}
                  placeholder="https://..."
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-700 px-4 py-2 font-bold text-white hover:bg-cyan-800 disabled:cursor-wait disabled:opacity-60"
              >
                <FiUploadCloud aria-hidden="true" />
                {busy ? "Submitting..." : submission ? "Resubmit project" : "Submit final project"}
              </button>
            </form>
          )}
          {notice && (
            <p role={notice.includes("could not") ? "alert" : "status"} className="mt-3 text-sm">
              {notice}
            </p>
          )}
        </>
      )}
    </article>
  );
}

export default function AcademyCapstone() {
  const { user } = useAcademyAuth();
  const [courses, setCourses] = useState([]);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user?.id || !supabase) return;
    const { data: enrollments, error: enrollmentError } = await supabase
      .from("academy_enrollments")
      .select(
        "course_id, status, enrolled_at, academy_courses!academy_enrollments_course_id_fkey(id, title)",
      )
      .eq("student_id", user.id)
      .in("status", ["active", "completed"])
      .order("enrolled_at", { ascending: false });

    if (enrollmentError) {
      setError(enrollmentError.message);
      setState("error");
      return;
    }
    const enrollmentByCourse = new Map();
    for (const enrollment of enrollments ?? []) {
      if (!enrollmentByCourse.has(enrollment.course_id)) {
        enrollmentByCourse.set(enrollment.course_id, enrollment);
      }
    }
    const results = await Promise.all(
      [...enrollmentByCourse.values()].map(async (enrollment) => {
        const result = await getAcademyCourseCapstoneState(enrollment.course_id);
        return {
          course: enrollment.academy_courses,
          enrollmentStatus: enrollment.status,
          ...result.data,
          error: result.error,
        };
      }),
    );
    const failure = results.find((result) => result.error)?.error;
    setCourses(results.filter((result) => result.course));
    setError(failure?.message ?? "");
    setState(failure ? "error" : "ready");
  }, [user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-7">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
          Your course milestone
        </p>
        <h1 className="mt-2 text-3xl font-extrabold">Final projects</h1>
        <p className="mt-2 max-w-2xl text-slate-600 dark:text-slate-300">
          Complete every published lesson to unlock your course project. A
          project score of at least 70/100 earns an Algorise Tech Explorers
          certificate automatically.
        </p>
      </header>
      {state === "loading" && <p role="status">Loading your projects...</p>}
      {state === "error" && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
          Your projects could not be loaded. {error}
        </p>
      )}
      {state === "ready" && courses.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
          <p className="font-semibold">No active or completed course yet.</p>
          <Link to="/academy/courses" className="mt-3 inline-flex font-bold text-cyan-700 dark:text-cyan-300">
            Browse courses
          </Link>
        </div>
      )}
      <div className="grid gap-4">
        {state === "ready" && courses.map((course) => (
          <CapstoneCard
            key={course.course_id ?? course.course?.id}
            courseId={course.course_id ?? course.course?.id}
            courseTitle={course.course?.title}
            state={course}
            onReload={load}
          />
        ))}
      </div>
    </div>
  );
}
