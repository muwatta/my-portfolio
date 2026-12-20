import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  getAcademyLesson,
  getNextAcademyLesson,
  isAcademyLessonUnlocked,
} from "../lib/academy";
import {
  cacheAcademySnapshot,
  getAcademyLessonProgress,
  getAcademyLessonPack,
  getOfflineNextLesson,
  isAcademyNetworkError,
  saveOptimisticAcademyLessonProgress,
  rollbackOptimisticAcademyLessonProgress,
} from "../lib/academyOffline";
import {
  createAcademyOperationId,
  enqueueAcademyOperation,
  requestAcademyOperationSync,
} from "../lib/academySync";
import {
  getOfflineRecord,
  OFFLINE_STORES,
  putOfflineRecord,
} from "../lib/offlineStore";
import AcademyConnectionState from "../components/academy/AcademyConnectionState";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
import { useAcademyAuth } from "../hooks/useAcademyAuth";
import { friendlyError } from "../lib/utils";
import LessonContent from "../components/academy/LessonContent";
import TopicStepper from "../components/academy/TopicStepper";
import CppEditor from "../components/academy/CppEditor";
import PythonEditor from "../components/academy/PythonEditor";
import TerminalEditor from "../components/academy/TerminalEditor";

export default function AcademyLesson() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAcademyAuth();
  const [lesson, setLesson] = useState(null);
  const [state, setState] = useState("loading");
  const [locked, setLocked] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [step, setStep] = useState("learn");
  const [stepReady, setStepReady] = useState(false);
  const [codeDrafts, setCodeDrafts] = useState({});
  const [notice, setNotice] = useState("");
  const [servedFromPack, setServedFromPack] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const automaticCompletionStarted = useRef(false);
  const requestedStep = searchParams.get("step");
  const autoCompleteAfterTask = searchParams.get("autoComplete") === "1";
  const network = useNetworkStatus();

  const queueLessonProgress = useCallback(
    async (type, patch, initialProgress = null) => {
      const operationId = createAcademyOperationId();
      try {
        await saveOptimisticAcademyLessonProgress(
          user.id,
          id,
          operationId,
          patch,
          initialProgress,
        );
        await enqueueAcademyOperation(user.id, {
          operationId,
          type,
          payload: { lessonId: id, studentId: user.id },
          sequenceKey: `lesson:${id}`,
        });
      } catch (error) {
        await rollbackOptimisticAcademyLessonProgress(
          user.id,
          id,
          operationId,
          error?.message || "Lesson progress could not be queued.",
        );
        throw error;
      }
      return {
        operationId,
        sync: requestAcademyOperationSync(user.id, operationId),
      };
    },
    [id, user.id],
  );

  useEffect(() => {
    let cancelled = false;
    setStepReady(false);
    // Ask the server whether this lesson is available before marking it started
    // or rendering it. Marking first and swallowing the failure, which is what
    // this used to do, meant a locked lesson still displayed its content and the
    // refusal was invisible.
    (async () => {
      let lessonResult;
      let offlinePack = false;
      if (!navigator.onLine) {
        const pack = await getAcademyLessonPack(user.id, id);
        if (cancelled) return;
        if (!pack) {
          setLesson(null);
          setLocked(false);
          setServedFromPack(false);
          setState("error");
          setStepReady(true);
          return;
        }
        if (!pack.unlockedAtDownload) {
          setLocked(true);
          setState("ready");
          setStepReady(true);
          return;
        }
        lessonResult = { data: pack, error: null, configured: true };
        offlinePack = true;
      } else {
        const { data: available, error: checkError } =
          await isAcademyLessonUnlocked(id, user.id);
        if (cancelled) return;
        if (!checkError && available === false) {
          setLocked(true);
          setState("ready");
          return;
        }
        const fetched = await getAcademyLesson(id, user.id);
        if (cancelled) return;
        if (fetched.error && isAcademyNetworkError(fetched.error)) {
          const pack = await getAcademyLessonPack(user.id, id);
          if (cancelled) return;
          if (!pack) {
            lessonResult = {
              data: null,
              error: fetched.error,
              configured: fetched.configured,
            };
          } else if (!pack.unlockedAtDownload) {
            setLocked(true);
            setState("ready");
            setStepReady(true);
            return;
          } else {
            lessonResult = {
              data: pack,
              error: null,
              configured: true,
            };
            offlinePack = true;
          }
        } else {
          lessonResult = fetched;
          if (!fetched.error && fetched.data) {
            try {
              await cacheAcademySnapshot(
                user.id,
                OFFLINE_STORES.lessons,
                id,
                fetched.data,
              );
            } catch {
              setNotice("The lesson loaded, but its latest content could not be cached on this device.");
            }
          }
        }
      }
      setLocked(false);
      setServedFromPack(offlinePack);
      const progressPatch = {
        started_at:
          lessonResult.data?.progress?.started_at || new Date().toISOString(),
      };
      void queueLessonProgress(
        "lesson_start",
        progressPatch,
        lessonResult.data?.progress,
      )
        .then(({ sync }) => {
          if (!navigator.onLine && !cancelled) {
            setNotice("Lesson progress is saved on this device and will sync when connected.");
          }
          return sync.then((result) => {
            if (result.status === "failed" && !cancelled) {
              setNotice(result.error || "The server rejected this lesson start.");
            }
          });
        })
        .catch((error) => {
          if (!cancelled) {
            setNotice(
              error?.message ||
                "Lesson progress could not be saved. Check your connection and reopen this lesson.",
            );
          }
        });
      const { data, error, configured } = lessonResult;
      let savedStep = null;
      let savedCode = null;
      try {
        [savedStep, savedCode] = await Promise.all([
          getOfflineRecord(
            OFFLINE_STORES.drafts,
            user.id,
            `lesson:${id}:step`,
          ),
          getOfflineRecord(
            OFFLINE_STORES.drafts,
            user.id,
            `lesson:${id}:code`,
          ),
        ]);
      } catch {
        setNotice("Some saved lesson work could not be restored on this device.");
      }
      if (cancelled) return;
      const savedProgress = await getAcademyLessonProgress(user.id, id);
      if (cancelled) return;
      const lessonData = data
        ? { ...data, progress: savedProgress.progress ?? data.progress }
        : data;
      setLesson(lessonData);
      setCompleted(Boolean(lessonData?.progress?.completed_at));
      setState(error ? "error" : configured ? "ready" : "unconfigured");
      const availableSteps = [
        "learn",
        ...(data?.exercises?.length ||
        data?.academy_weeks?.academy_courses?.language === "cpp"
          ? ["practice"]
          : []),
        ...(data?.tasks?.length ? ["task"] : []),
      ];
      setStep(
        availableSteps.includes(requestedStep)
          ? requestedStep
          : availableSteps.includes(savedStep?.step)
            ? savedStep.step
            : "learn",
      );
      setCodeDrafts(savedCode?.codeDrafts ?? {});
      setStepReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [id, queueLessonProgress, requestedStep, user.id, reloadToken]);

  useEffect(() => {
    if (!stepReady || !lesson) return undefined;
    const timer = window.setTimeout(() => {
      void putOfflineRecord(
        OFFLINE_STORES.drafts,
        user.id,
        `lesson:${id}:step`,
        { step, savedAt: new Date().toISOString() },
      ).catch(() => setNotice("Your lesson position could not be saved on this device."));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [id, lesson, step, stepReady, user.id]);

  useEffect(() => {
    if (!stepReady || !lesson || !Object.keys(codeDrafts).length) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      void putOfflineRecord(
        OFFLINE_STORES.drafts,
        user.id,
        `lesson:${id}:code`,
        { codeDrafts, savedAt: new Date().toISOString() },
      ).catch(() => setNotice("Your lesson code could not be saved on this device."));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [codeDrafts, id, lesson, stepReady, user.id]);

  async function completeLesson() {
    const completedAt =
      lesson?.progress?.completed_at || new Date().toISOString();
    try {
      const { sync } = await queueLessonProgress(
        "lesson_complete",
        { completed_at: completedAt },
        lesson?.progress,
      );
      setCompleted(true);
      setLesson((current) => ({
        ...current,
        progress: { ...(current?.progress ?? {}), completed_at: completedAt },
      }));
      if (!navigator.onLine) {
        setNotice("Lesson completion saved on this device and will sync later.");
        return;
      }
      const result = await sync;
      if (result.status === "failed") {
        const progress = await getAcademyLessonProgress(user.id, id);
        setLesson((current) => ({ ...current, progress: progress.progress }));
        setCompleted(Boolean(progress.progress?.completed_at));
        setNotice(result.error || "The server rejected this lesson completion.");
      } else {
        setNotice(
          result.status === "pending"
            ? "Lesson completion is saved and waiting to sync."
            : "",
        );
      }
    } catch (error) {
      setNotice(
        friendlyError(
          error,
          "Lesson completion could not be saved. Please try again.",
        ),
      );
    }
  }

  const lessonScoredExercises = (lesson?.exercises ?? []).filter(
    (exercise) => exercise.question_type !== "programming",
  );
  const isCppLesson =
    lesson?.academy_weeks?.academy_courses?.language === "cpp";
  const lessonPracticeDone =
    Boolean(lesson?.practiceSessionCompleted) ||
    (!isCppLesson &&
      (lessonScoredExercises.length === 0 ||
        lessonScoredExercises.every((exercise) => exercise.completed)));
  const lessonTasksDone = (lesson?.tasks ?? []).every((task) =>
    Boolean(task.submission),
  );

  useEffect(() => {
    automaticCompletionStarted.current = false;
  }, [id]);

  useEffect(() => {
    if (!stepReady || !requestedStep) return undefined;
    const timer = window.setTimeout(() => {
      document
        .getElementById(`topic-step-${requestedStep}`)
        ?.scrollIntoView({ block: "start" });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [requestedStep, stepReady]);

  useEffect(() => {
    if (
      !stepReady ||
      state !== "ready" ||
      !lesson ||
      !autoCompleteAfterTask ||
      completed ||
      !lessonPracticeDone ||
      !lessonTasksDone ||
      automaticCompletionStarted.current
    )
      return undefined;

    automaticCompletionStarted.current = true;
    let cancelled = false;
    async function completeAndAdvance() {
      const completedAt =
        lesson.progress?.completed_at || new Date().toISOString();
      try {
        const { sync } = await queueLessonProgress(
          "lesson_complete",
          { completed_at: completedAt },
          lesson.progress,
        );
        if (cancelled) return;
        setCompleted(true);
        setLesson((current) => ({
          ...current,
          progress: { ...(current?.progress ?? {}), completed_at: completedAt },
        }));
        if (!navigator.onLine) {
          const next = await getOfflineNextLesson(user.id, lesson);
          if (cancelled) return;
          if (!next.found) {
            setNotice("Lesson completion is saved. Reconnect to check what unlocks next.");
            return;
          }
          if (!next.unlocked) {
            setNotice("Next lesson unlocks after sync.");
            return;
          }
          navigate(
            `/academy/lessons/${encodeURIComponent(next.lesson.id)}`,
            { replace: true },
          );
          return;
        }
        const syncResult = await sync;
        if (cancelled) return;
        if (syncResult.status !== "synced") {
          setNotice(
            syncResult.error ||
              "Lesson completion is saved and waiting for the server before advancing.",
          );
          if (syncResult.status === "failed") {
            const progress = await getAcademyLessonProgress(user.id, id);
            setLesson((current) => ({
              ...current,
              progress: progress.progress,
            }));
            setCompleted(Boolean(progress.progress?.completed_at));
          }
          return;
        }
        const nextLesson = await getNextAcademyLesson(user.id, id);
        if (cancelled) return;
        if (nextLesson.error) {
          setNotice(
            "Your lesson is complete, but the next lesson could not be loaded. Open the lessons list to continue.",
          );
          return;
        }
        navigate(
          nextLesson.data
            ? `/academy/lessons/${encodeURIComponent(nextLesson.data.id)}`
            : "/academy/lessons",
          { replace: true },
        );
      } catch (error) {
        if (!cancelled) {
          setNotice(
            friendlyError(
              error,
              "Your work was submitted, but the lesson could not be completed automatically.",
            ),
          );
        }
      }
    }

    void completeAndAdvance();
    return () => {
      cancelled = true;
    };
  }, [
    autoCompleteAfterTask,
    completed,
    id,
    queueLessonProgress,
    lessonPracticeDone,
    lesson,
    lessonTasksDone,
    navigate,
    state,
    stepReady,
    user.id,
  ]);

  if (state === "loading")
    return <AcademyConnectionState loading title="" description="" showChallenge={false} />;
  if (state === "unconfigured")
    return (
      <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        Connect Supabase to load this lesson.
      </p>
    );
  if (locked)
    return (
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold">This lesson is not unlocked yet</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Lessons open in order. Finish the one before this and it will unlock
          straight away, with nothing extra to do.
        </p>
        <Link
          to="/academy/lessons"
          className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
          Back to your lessons
        </Link>
      </section>
    );
  if (state === "error" || !lesson)
    return (
      <AcademyConnectionState
        online={network.online}
        slow={network.slow}
        title={network.online ? "This lesson is not available" : "This lesson is not downloaded"}
        description={
          network.online
            ? "It may still be a draft, or it may have moved. Open the lesson list to see what is published."
            : "This lesson has no downloaded pack. Reconnect and download the course to keep it available offline."
        }
        onRetry={
          network.online
            ? undefined
            : () => setReloadToken((value) => value + 1)
        }
      >
        <Link to="/academy/lessons" className="button-secondary mt-4 inline-flex">
          Back to lessons
        </Link>
      </AcademyConnectionState>
    );

  const content = lesson.content || {};
  // Driven by academy_courses.language so a new course in a new language needs
  // no change here.
  const courseLanguage = lesson.academy_weeks?.academy_courses?.language ?? "python";
  const courseSlug = lesson.academy_weeks?.academy_courses?.slug ?? "";
  const isCppCourse = courseLanguage === "cpp";
  const isTerminalCourse = courseLanguage === "shell";
  const practice = lesson.exercises ?? [];
  const scoredPractice = practice.filter(
    (exercise) => exercise.question_type !== "programming",
  );
  const tasks = lesson.tasks ?? [];
  const practiceDone =
    Boolean(lesson.practiceSessionCompleted) ||
    (!isCppCourse &&
      (scoredPractice.length === 0 ||
        scoredPractice.every((exercise) => exercise.completed)));
  const taskDone = tasks.every((task) => Boolean(task.submission));
  const jumpTo = (target) => {
    setStep(target);
    void putOfflineRecord(
      OFFLINE_STORES.drafts,
      user.id,
      `lesson:${id}:step`,
      { step: target, savedAt: new Date().toISOString() },
    ).catch(() => setNotice("Your lesson position could not be saved on this device."));
    document
      .getElementById(`topic-step-${target}`)
      ?.scrollIntoView({ block: "start" });
  };

  return (
    <article className="max-w-3xl space-y-7">
      <Link
        to="/academy/lessons"
        className="text-sm font-semibold text-blue-600"
      >
        ← All lessons
      </Link>
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">
          Week {lesson.academy_weeks?.week_number ?? "?"}
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">
          {lesson.title}
        </h1>
      </header>

      {servedFromPack && (
        <p
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
        >
          Offline lesson pack in use. Progress and practice results will sync
          when you reconnect.
        </p>
      )}
      <TopicStepper
        current={step}
        learnDone={completed}
        practiceCount={
          isCppCourse ? Math.max(scoredPractice.length, 1) : scoredPractice.length
        }
        taskCount={tasks.length}
        practiceDone={practiceDone}
        taskDone={taskDone}
        onJump={jumpTo}
      />
      <section id="topic-step-learn">
        <h2 className="text-xl font-bold">What you will learn</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-600 dark:text-slate-300">
          {(lesson.objectives ?? []).map((objective) => (
            <li key={objective}>{objective}</li>
          ))}
        </ul>
      </section>
      <LessonContent content={content} />
      {lesson.subtopics?.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">Subtopics</h2>
          {lesson.subtopics.map((subtopic) => (
            <article
              key={subtopic.id}
              className="space-y-2 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
            >
              <h3 className="font-semibold">{subtopic.title}</h3>
              {subtopic.concept && (
                <p className="text-sm font-medium">{subtopic.concept}</p>
              )}
              {subtopic.explanation && (
                <p className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
                  {subtopic.explanation}
                </p>
              )}
              {subtopic.example && (
                <pre className="overflow-x-auto rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-950">
                  {subtopic.example}
                </pre>
              )}
            </article>
          ))}
        </section>
      )}
      {isCppCourse && content.starter_code && (
        <section className="space-y-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">
              C++ embedded-systems terminal
            </p>
            <h2 className="mt-1 text-2xl font-bold">Write and run C++</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              Edit the starter program, run it in your browser, and experiment
              with the lesson. Hardware calls are simulated here; nothing is
              sent to a device or the server.
            </p>
          </div>
          <CppEditor
            starterCode={content.starter_code}
            code={codeDrafts.cpp}
            onCodeChange={(code) =>
              setCodeDrafts((current) => ({ ...current, cpp: code }))
            }
          />
        </section>
      )}
      {isTerminalCourse && content.starter_code && (
        <section className="space-y-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">
              Command terminal
            </p>
            <h2 className="mt-1 text-2xl font-bold">Run the commands yourself</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              Type the commands rather than reading about them. This terminal is
              sandboxed in your browser: it has its own small filesystem and only
              the commands from the lesson, and nothing it does reaches your
              computer or the server.
            </p>
          </div>
          <TerminalEditor starterScript={content.starter_code} />
        </section>
      )}
      {/* Optional all the way down. These come from a join, and a lesson whose
          week or course is missing used to throw here and take the whole page
          with it, which is what a blank page with no error is. */}
      {courseSlug === "python-for-ai-machine-learning" && (
        <section className="space-y-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">
              Practice terminal
            </p>
            <h2 className="mt-1 text-2xl font-bold">Rewrite and run the code</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              Edit the starter code, run it in your browser, and experiment
              with your own changes. Nothing is sent to the server.
            </p>
          </div>
          <PythonEditor
            starterCode={content.starter_code || "print('Hello, engineer!')"}
            code={codeDrafts.python}
            onCodeChange={(code) =>
              setCodeDrafts((current) => ({ ...current, python: code }))
            }
          />
        </section>
      )}
      {(practice.length > 0 || isCppCourse) && (
        <section
          id="topic-step-practice"
          className="rounded-xl border border-slate-200 p-5 dark:border-slate-800"
        >
          <h2 className="text-xl font-bold">Practice</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {lesson.practiceSessionCompleted
              ? "Your lesson practice set is complete. This counts toward the lesson requirements."
              : isCppCourse
                ? "Pass the five-question practice set generated from this lesson’s learning content."
                : scoredPractice.length > 0
                ? `${scoredPractice.filter((exercise) => exercise.completed).length} of ${scoredPractice.length} scored questions passed.`
                : "This lesson’s practice is generated from its own learning content so it assesses the right topics."}
          </p>
          <ul className="mt-3 space-y-1 text-sm text-slate-700 dark:text-slate-300">
            {practice.slice(0, 6).map((exercise) => (
              <li key={exercise.id} className="flex items-start gap-2">
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="min-w-0 flex-1">{exercise.title}</span>
                {exercise.completed && (
                  <span className="shrink-0 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Passed
                  </span>
                )}
              </li>
            ))}
            {practice.length > 6 ? (
              <li className="text-slate-500">
                and {practice.length - 6} more
              </li>
            ) : null}
          </ul>
          <Link
            className="button-primary mt-4 inline-flex"
            to={`/academy/practice?lesson=${encodeURIComponent(id)}`}
            onClick={() =>
              void putOfflineRecord(
                OFFLINE_STORES.drafts,
                user.id,
                `lesson:${id}:step`,
                { step: "practice", savedAt: new Date().toISOString() },
              ).catch(() =>
                setNotice("Your lesson position could not be saved on this device."),
              )
            }
          >
            Start lesson practice
          </Link>
        </section>
      )}

      {tasks.length > 0 && (
        <section
          id="topic-step-task"
          className="rounded-xl border border-slate-200 p-5 dark:border-slate-800"
        >
          <h2 className="text-xl font-bold">Task</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            The work you hand in for this topic.
          </p>
          <ul className="mt-3 space-y-3">
            {tasks.map((task) => {
              const submission = task.submission;
              const result = submission?.academy_submission_results?.[0] ??
                submission?.academy_submission_results;
              const score = result?.final_score ?? result?.objective_score;
              const max = result?.max_score ?? task.points;
              return (
                <li
                  key={task.assignmentId}
                  className="rounded-lg border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-semibold">{task.title}</p>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {task.points ? `${task.points} points` : null}
                      {task.dueAt ? ` · due ${new Date(task.dueAt).toLocaleString()}` : ""}
                    </span>
                  </div>
                  {task.instructions && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
                      {task.instructions}
                    </p>
                  )}

                  {submission ? (
                    <div className="mt-2 space-y-1 text-sm">
                      <p className="text-slate-600 dark:text-slate-300">
                        Attempt {submission.attempt_number} submitted
                        {submission.submitted_at
                          ? ` on ${new Date(submission.submitted_at).toLocaleDateString()}`
                          : ""}
                        {" · "}
                        <span className="font-semibold">
                          {submission.status.replace(/_/g, " ")}
                        </span>
                      </p>
                      {submission.status !== "graded" && (
                        <p className="font-semibold text-amber-700 dark:text-amber-300">
                          Submitted — awaiting review. You can continue to the
                          next lesson.
                        </p>
                      )}
                      {score != null ? (
                        <p className="font-semibold">
                          {score}
                          {max ? ` out of ${max}` : ""}
                        </p>
                      ) : null}
                      {result?.teacher_feedback ? (
                        <p className="text-slate-600 dark:text-slate-300">
                          Teacher feedback: {result.teacher_feedback}
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                      Not submitted yet.
                      {task.retryLimit
                        ? ` Up to ${task.retryLimit} attempt${task.retryLimit === 1 ? "" : "s"}.`
                        : ""}
                    </p>
                  )}

                  <Link
                    className="button-secondary mt-3 inline-flex"
                    to={`/academy/assignments/${task.assignmentId}?returnTo=${encodeURIComponent(`/academy/lessons/${id}?step=task&autoComplete=1`)}`}
                  >
                    {submission ? "View or resubmit" : "Open task"}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {notice && <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{notice}</p>}
      <div className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
        <h2 className="text-xl font-bold">
          {completed && practiceDone && taskDone
            ? "Topic complete"
            : completed
              ? "Required activities remain"
              : "Finished this topic?"}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {completed
            ? practiceDone && taskDone
              ? "Nice work. The next topic is now unlocked. Assignment grading can happen later."
              : "Complete every scored practice question and submit each task to unlock the next topic. Grading is not required to continue."
            : "Mark it complete to unlock the next topic and add it to your progress."}
        </p>
        <button
          type="button"
          className="button-primary mt-4"
          onClick={completeLesson}
          disabled={completed || !practiceDone || !taskDone}
        >
          {completed
            ? practiceDone && taskDone
              ? "Topic completed"
              : "Complete required activities above"
            : practiceDone && taskDone
              ? "Mark topic complete"
              : "Complete required activities first"}
        </button>
      </div>
    </article>
  );
}
