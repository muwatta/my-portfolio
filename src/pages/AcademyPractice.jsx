import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  getAcademyLessons,
  getAcademyLesson,
  getAcademyPracticeQuestionCounts,
  getAcademyExerciseFeedback,
  getNextAcademyLesson,
  generateAcademyPracticeSession,
  getLatestIncompleteAcademyPracticeSession,
  submitObjectiveAnswer,
} from "../lib/academy";
import CppEditor from "../components/academy/CppEditor";
import PythonEditor from "../components/academy/PythonEditor";
import { useAcademyAuth } from "../hooks/useAcademyAuth";
import { friendlyError } from "../lib/utils";
import {
  fetchWithOfflineFallback,
  getAcademyLessonPack,
  getOfflineNextLesson,
  saveOptimisticAcademyLessonProgress,
} from "../lib/academyOffline";
import {
  getOfflineRecord,
  OFFLINE_STORES,
  putOfflineRecord,
} from "../lib/offlineStore";
import {
  classifyAcademySyncFailure,
  createAcademyOperationId,
  enqueueAcademyOperation,
  requestAcademyOperationSync,
} from "../lib/academySync";
import AcademyConnectionState from "../components/academy/AcademyConnectionState";
import ProtectedContent from "../components/academy/ProtectedContent";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
import { shuffleChoices } from "../lib/shuffleChoices";

const makeOperationId = () =>
  globalThis.crypto?.randomUUID?.() ||
  `practice-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const makeSessionId = () =>
  globalThis.crypto?.randomUUID?.() ||
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
    const value = Math.floor(Math.random() * 16);
    return (character === "x" ? value : (value & 0x3) | 0x8).toString(16);
  });
const DIFFICULTY_LABELS = {
  easy: "Easy",
  beginner: "Easy",
  intermediate: "Intermediate",
  developing: "Intermediate",
  medium: "Intermediate",
  hard: "Hard",
  challenge: "Hard",
  advanced: "Hard",
};
export default function AcademyPractice() {
  const { user } = useAcademyAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchParamsSetter = useRef(setSearchParams);
  searchParamsSetter.current = setSearchParams;
  const navigate = useNavigate();
  const selectedLessonId = searchParams.get("lesson");
  const practiceSessionId = searchParams.get("session");
  const [exercises, setExercises] = useState([]);
  const [practiceCourseLanguage, setPracticeCourseLanguage] = useState(null);
  const [state, setState] = useState("loading");
  const [loadError, setLoadError] = useState(null);
  const [offline, setOffline] = useState(false);
  const [answers, setAnswers] = useState({});
  const [codeDrafts, setCodeDrafts] = useState({});
  const [operationIds, setOperationIds] = useState({});
  const [results, setResults] = useState({});
  const [submitting, setSubmitting] = useState(null);
  const [loadedDraftKey, setLoadedDraftKey] = useState(null);
  const [draftSaveState, setDraftSaveState] = useState("idle");
  const [advanceNotice, setAdvanceNotice] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [hubState, setHubState] = useState("loading");
  const [hubLessons, setHubLessons] = useState([]);
  const [practiceCounts, setPracticeCounts] = useState({});
  const [practiceCountError, setPracticeCountError] = useState(false);
  const [resumeSession, setResumeSession] = useState(null);
  const [hubError, setHubError] = useState(null);
  const [lessonSearch, setLessonSearch] = useState("");
  const advancedSession = useRef(null);
  const network = useNetworkStatus();
  const draftKey = selectedLessonId
    ? `practice:${selectedLessonId}:${practiceSessionId || "pending"}`
    : "practice:all";
  const visibleExercises = selectedLessonId
    ? exercises.filter((exercise) => exercise.lesson_id === selectedLessonId)
    : exercises;
  const choicesByExercise = useMemo(
    () =>
      new Map(
        exercises
          .filter((exercise) =>
            !selectedLessonId || exercise.lesson_id === selectedLessonId,
          )
          .filter((exercise) =>
            ["multiple_choice", "true_false"].includes(exercise.question_type),
          )
          .map((exercise) => [
            exercise.id,
            shuffleChoices(
              exercise.question_type === "true_false"
                ? ["true", "false"]
                : exercise.choices || [],
            ),
          ]),
      ),
    [exercises, selectedLessonId],
  );
  const practiceLanguage =
    practiceCourseLanguage || visibleExercises[0]?.language || null;
  const practiceLanguageLabel = practiceLanguage
    ? practiceLanguage === "cpp"
      ? "C++"
      : practiceLanguage === "shell"
        ? "Terminal"
        : "Python"
    : "Practice";
  const resumeLesson = resumeSession
    ? hubLessons.find((lesson) => lesson.id === resumeSession.lesson_id)
    : null;
  const filteredHubLessons = useMemo(() => {
    const search = lessonSearch.trim().toLocaleLowerCase();
    if (!search) return hubLessons;
    return hubLessons.filter((lesson) =>
      [
        lesson.title,
        lesson.academy_weeks?.academy_courses?.title,
        lesson.academy_weeks?.week_number,
        lesson.lesson_number,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase()
        .includes(search),
    );
  }, [hubLessons, lessonSearch]);

  useEffect(() => {
    if (selectedLessonId) return undefined;
    let cancelled = false;
    setHubState("loading");
    setHubError(null);
    async function loadPracticeHub() {
      try {
        const [lessonResult, exerciseResult, resumeResult] = await Promise.all([
          getAcademyLessons(user.id),
          getAcademyPracticeQuestionCounts(user.id),
          getLatestIncompleteAcademyPracticeSession(user.id),
        ]);
        if (cancelled) return;
        if (!lessonResult.configured) {
          setHubState("unconfigured");
          return;
        }
        if (lessonResult.error) {
          setHubError(lessonResult.error);
          setHubState("error");
          return;
        }
        if (exerciseResult.error || resumeResult.error) {
          setHubError(exerciseResult.error || resumeResult.error);
        }
        setHubLessons(lessonResult.data ?? []);
        setPracticeCounts(exerciseResult.data ?? {});
        setPracticeCountError(Boolean(exerciseResult.error));
        setResumeSession(resumeResult.data ?? null);
        setHubState("ready");
      } catch (error) {
        if (cancelled) return;
        setHubError(error);
        setHubState("error");
      }
    }
    void loadPracticeHub();
    return () => {
      cancelled = true;
    };
  }, [reloadToken, selectedLessonId, user.id]);

  useEffect(() => {
    if (!selectedLessonId) return;
    if (!navigator.onLine) return;
    if (practiceSessionId && !searchParams.has("level")) return;
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete("level");
        if (!next.has("session")) next.set("session", makeSessionId());
        return next;
      },
      { replace: true },
    );
  }, [practiceSessionId, searchParams, selectedLessonId, setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    setLoadedDraftKey(null);
    setState("loading");
    async function loadPractice() {
      setPracticeCourseLanguage(null);
      setOffline(!navigator.onLine);
      if (!selectedLessonId) {
        setExercises([]);
        setAnswers({});
        setCodeDrafts({});
        setOperationIds({});
        setResults({});
        setOffline(false);
        setLoadError(null);
        setState("ready");
        setLoadedDraftKey(draftKey);
        return;
      }
      if (selectedLessonId && !practiceSessionId && navigator.onLine) return;
      try {
        let selectedLesson;
        let lessonPack = null;
        if (!navigator.onLine) {
          lessonPack = await getAcademyLessonPack(user.id, selectedLessonId);
          if (cancelled) return;
          if (!lessonPack) {
            setExercises([]);
            setLoadError(
              new Error("This lesson has no downloaded pack for offline practice."),
            );
            setState("error");
            setLoadedDraftKey(draftKey);
            return;
          }
          if (!lessonPack.unlockedAtDownload) {
            setExercises([]);
            setLoadError(null);
            setState("locked-offline");
            setLoadedDraftKey(draftKey);
            return;
          }
          selectedLesson = lessonPack;
        } else {
          const { data: lessons, error: lessonsError, configured } =
            await getAcademyLessons(user.id);
          if (cancelled) return;
          if (!configured) {
            setState("unconfigured");
            return;
          }
          selectedLesson = (lessons ?? []).find(
            (lesson) => lesson.id === selectedLessonId,
          );
          if (!selectedLesson && !lessonsError) {
            setPracticeCourseLanguage(null);
            setExercises([]);
            setLoadError(null);
            setState("course-mismatch");
            return;
          }
        }
        if (selectedLesson) {
          setPracticeCourseLanguage(
            selectedLesson.academy_weeks?.academy_courses?.language ?? null,
          );
        }
        const sessionId =
          practiceSessionId || lessonPack?.practiceSessionId || null;
        if (sessionId && !practiceSessionId) {
          searchParamsSetter.current(
            (current) => {
              const next = new URLSearchParams(current);
              next.set("session", sessionId);
              return next;
            },
            { replace: true },
          );
          return;
        }
        if (!sessionId) {
          setExercises([]);
          setLoadError(
            new Error(
              "No cached practice set is available for this lesson. Reconnect and prepare practice before going offline.",
            ),
          );
          setState("error");
          setLoadedDraftKey(draftKey);
          return;
        }
        const result = await fetchWithOfflineFallback({
          userId: user.id,
          store: OFFLINE_STORES.exercises,
          id: `practice:${selectedLessonId}:${sessionId}`,
          allowEmpty: false,
          fetcher: async () => {
            const session = await generateAcademyPracticeSession(
              selectedLessonId,
              sessionId,
            );
            if (session.error) {
              return { data: null, error: session.error, configured: true };
            }
            if (!Array.isArray(session.data?.questions)) {
              return {
                data: null,
                error: new Error("The practice service returned an invalid question set."),
                configured: true,
              };
            }
            if (session.data.questions.length === 0) {
              return {
                data: null,
                error: new Error("No practice questions are available for this lesson yet."),
                configured: true,
              };
            }
            return {
              data: session.data.questions,
              error: null,
              configured: true,
            };
          },
        });
        let draft = null;
        try {
          draft = await getOfflineRecord(
            OFFLINE_STORES.drafts,
            user.id,
            draftKey,
          );
          setDraftSaveState("idle");
        } catch {
          setDraftSaveState("error");
        }
        if (cancelled) return;
        setOffline(Boolean(result.offline));
        setExercises(result.data ?? []);
        setLoadError(
          result.error && !navigator.onLine
            ? new Error(
                "No cached practice set is available for this session. Reconnect and prepare it before going offline.",
              )
            : result.error ?? null,
        );
        setAnswers(draft?.answers ?? {});
        setCodeDrafts(draft?.codeDrafts ?? {});
        setOperationIds(draft?.operationIds ?? {});
        setResults(draft?.results ?? {});
        setState(
          result.error ? "error" : result.configured ? "ready" : "unconfigured",
        );
        setLoadedDraftKey(draftKey);
      } catch {
        if (cancelled) return;
        setLoadError(new Error("Practice questions could not be loaded."));
        setState("error");
      }
    }
    void loadPractice();
    return () => {
      cancelled = true;
    };
  }, [
    draftKey,
    practiceSessionId,
    reloadToken,
    selectedLessonId,
    user.id,
  ]);

  useEffect(() => {
    const handleUpdatedOperation = (event) => {
      const operation = event.detail;
      if (
        operation?.userId !== user.id ||
        operation.type !== "objective_answer" ||
        operation.lessonId !== selectedLessonId ||
        operation.sessionId !== practiceSessionId
      ) {
        return;
      }
      void getOfflineRecord(OFFLINE_STORES.drafts, user.id, draftKey)
        .then((draft) => {
          if (!draft) return;
          setAnswers(draft.answers ?? {});
          setResults(draft.results ?? {});
        })
        .catch(() => setDraftSaveState("error"));
    };
    window.addEventListener("academy-operation-synced", handleUpdatedOperation);
    window.addEventListener("academy-operation-failed", handleUpdatedOperation);
    return () =>
      {
        window.removeEventListener(
          "academy-operation-synced",
          handleUpdatedOperation,
        );
        window.removeEventListener(
          "academy-operation-failed",
          handleUpdatedOperation,
        );
      };
  }, [draftKey, practiceSessionId, selectedLessonId, user.id]);

  useEffect(() => {
    if (!selectedLessonId || loadedDraftKey !== draftKey) return undefined;
    const timer = window.setTimeout(() => {
      setDraftSaveState("saving");
      void putOfflineRecord(OFFLINE_STORES.drafts, user.id, draftKey, {
        answers,
        codeDrafts,
        operationIds,
        results: Object.fromEntries(
          Object.entries(results).filter(([, result]) => !result?.error),
        ),
      })
        .then(() => setDraftSaveState("saved"))
        .catch(() => setDraftSaveState("error"));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    answers,
    codeDrafts,
    draftKey,
    loadedDraftKey,
    operationIds,
    results,
    selectedLessonId,
    user.id,
  ]);

  function updateAnswer(exerciseId, answer) {
    setAnswers((current) => ({ ...current, [exerciseId]: answer }));
    setOperationIds((current) => {
      const next = { ...current };
      delete next[exerciseId];
      return next;
    });
    setResults((current) => {
      const next = { ...current };
      delete next[exerciseId];
      return next;
    });
  }

  async function submitAnswer(exerciseId) {
    const answer = answers[exerciseId] || "";
    const clientOperationId = operationIds[exerciseId] || makeOperationId();
    if (!operationIds[exerciseId]) {
      setOperationIds((current) => ({
        ...current,
        [exerciseId]: clientOperationId,
      }));
    }
    setSubmitting(exerciseId);
    let queueAttempted = false;
    const queueProvisionalAnswer = async () => {
      queueAttempted = true;
      await enqueueAcademyOperation(user.id, {
        operationId: clientOperationId,
        type: "objective_answer",
        payload: {
          lessonId: selectedLessonId,
          sessionId: practiceSessionId,
          exerciseId,
          answer,
          clientOperationId,
        },
      });
      setResults((current) => ({
        ...current,
        [exerciseId]: { pending: true },
      }));
      if (navigator.onLine) {
        void requestAcademyOperationSync(user.id, clientOperationId);
      }
    };
    try {
      if (!navigator.onLine) {
        await queueProvisionalAnswer();
        return;
      }
      const { data, error } = await submitObjectiveAnswer(
        exerciseId,
        answer,
        clientOperationId,
      );
      if (error) {
        if (!classifyAcademySyncFailure(error).permanent) {
          await queueProvisionalAnswer();
          return;
        }
        setResults((current) => ({
          ...current,
          [exerciseId]: {
            error: friendlyError(error, "Your answer could not be checked."),
          },
        }));
        return;
      }
      const { data: feedback, error: feedbackError } =
        await getAcademyExerciseFeedback(exerciseId);
      setResults((current) => ({
        ...current,
        [exerciseId]: {
          ...data,
          feedback,
          feedbackError: feedbackError
            ? friendlyError(feedbackError, "The explanation could not be loaded.")
            : null,
        },
      }));
    } catch (error) {
      if (queueAttempted) {
        setResults((current) => ({
          ...current,
          [exerciseId]: {
            error: friendlyError(
              error,
              "Your answer could not be saved for retry.",
            ),
          },
        }));
      } else if (!classifyAcademySyncFailure(error).permanent) {
        try {
          await queueProvisionalAnswer();
        } catch (queueError) {
          setResults((current) => ({
            ...current,
            [exerciseId]: {
              error: friendlyError(
                queueError,
                "Your answer could not be saved for retry.",
              ),
            },
          }));
        }
      } else {
        setResults((current) => ({
          ...current,
          [exerciseId]: {
            error: friendlyError(error, "Your answer could not be checked."),
          },
        }));
      }
    } finally {
      setSubmitting(null);
    }
  }

  const sessionPassed =
    Boolean(selectedLessonId && practiceSessionId) &&
    visibleExercises.length > 0 &&
    visibleExercises.every((exercise) => {
      const result = results[exercise.id];
      return (
        !result?.error &&
        !result?.pending &&
        (result?.passed > 0 ||
          (Number(result?.max_score) > 0 &&
            Number(result?.score) >= Number(result?.max_score)))
      );
    });

  useEffect(() => {
    if (state !== "ready" || !sessionPassed || !selectedLessonId || !practiceSessionId) {
      return undefined;
    }
    if (advancedSession.current === practiceSessionId) return undefined;
    advancedSession.current = practiceSessionId;
    let cancelled = false;

    async function advanceToNextPhase() {
      const lessonResult = !navigator.onLine
        ? { data: await getAcademyLessonPack(user.id, selectedLessonId) }
        : await getAcademyLesson(selectedLessonId, user.id);
      if (cancelled) return;
      if (lessonResult.error || !lessonResult.data) {
        setAdvanceNotice(
          "Practice passed, but the next lesson phase could not be loaded. Your answers are saved; use the lesson link to continue.",
        );
        return;
      }

      const tasks = lessonResult.data.tasks ?? [];
      const allTasksDone = tasks.every((task) => Boolean(task.submission));
      if (tasks.length && !allTasksDone) {
        navigate(
          `/academy/lessons/${encodeURIComponent(selectedLessonId)}?step=task&session=${encodeURIComponent(practiceSessionId)}`,
          { replace: true },
        );
        return;
      }

      const operationId = createAcademyOperationId();
      const completedAt =
        lessonResult.data.progress?.completed_at || new Date().toISOString();
      try {
        await saveOptimisticAcademyLessonProgress(
          user.id,
          selectedLessonId,
          operationId,
          { completed_at: completedAt },
          lessonResult.data.progress,
        );
        await enqueueAcademyOperation(user.id, {
          operationId,
          type: "lesson_complete",
          payload: { lessonId: selectedLessonId, studentId: user.id },
          sequenceKey: `lesson:${selectedLessonId}`,
        });
      } catch (error) {
        setAdvanceNotice(
          friendlyError(
            error,
            "Practice passed, but lesson completion could not be saved.",
          ),
        );
        return;
      }
      const sync = requestAcademyOperationSync(user.id, operationId);
      if (!navigator.onLine) {
        setAdvanceNotice(
          "Lesson completion is saved on this device and will sync later.",
        );
        const next = await getOfflineNextLesson(user.id, lessonResult.data);
        if (cancelled) return;
        if (!next.found) return;
        if (!next.unlocked) {
          setAdvanceNotice("Next lesson unlocks after sync.");
          return;
        }
        navigate(`/academy/lessons/${encodeURIComponent(next.lesson.id)}`, {
          replace: true,
        });
        return;
      }
      const syncResult = await sync;
      if (cancelled) return;
      if (syncResult.status !== "synced") {
        setAdvanceNotice(
          syncResult.error ||
            "Lesson completion is saved and waiting for the server before advancing.",
        );
        return;
      }
      const nextLesson = await getNextAcademyLesson(user.id, selectedLessonId);
      if (cancelled) return;
      if (nextLesson.error) {
        setAdvanceNotice(
          "The lesson is complete, but the next lesson could not be loaded. Your progress is saved; open the lessons list to continue.",
        );
        return;
      }
      navigate(
        nextLesson.data
          ? `/academy/lessons/${encodeURIComponent(nextLesson.data.id)}`
          : "/academy/lessons",
        { replace: true },
      );
    }

    void advanceToNextPhase();
    return () => {
      cancelled = true;
    };
  }, [
    navigate,
    practiceSessionId,
    selectedLessonId,
    sessionPassed,
    state,
    user.id,
  ]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">
          Practice lab
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          {selectedLessonId
            ? `Lesson practice · ${practiceLanguageLabel}`
            : "Practice Lab"}
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          {selectedLessonId
            ? "Your teacher-prepared question set mixes easy, intermediate, and hard questions when available. Your session is saved as you work."
            : "Pick up where you left off, choose a lesson, or try a standalone command-line topic."}
        </p>
      </header>
      {!selectedLessonId && hubState === "loading" && (
        <AcademyConnectionState
          loading
          title=""
          description=""
          showChallenge={false}
        />
      )}
      {!selectedLessonId && hubState === "unconfigured" && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Connect Supabase to load your practice lessons.
        </p>
      )}
      {!selectedLessonId && hubState === "error" && (
        <section
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800"
        >
          <p>{friendlyError(hubError, "Practice options could not be loaded.")}</p>
          <button
            className="button-secondary mt-3"
            type="button"
            onClick={() => setReloadToken((value) => value + 1)}
          >
            Try again
          </button>
        </section>
      )}
      {!selectedLessonId && hubState === "ready" && (
        <div className="space-y-6">
          {hubError && (
            <p
              role="status"
              className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
            >
              Some practice details could not be refreshed:{" "}
              {friendlyError(hubError, "please try reloading this page.")} You
              can still choose a lesson.
            </p>
          )}
          {resumeLesson && (
            <section className="overflow-hidden rounded-2xl border border-cyan-300 bg-gradient-to-br from-cyan-50 to-white shadow-sm dark:border-cyan-900 dark:from-cyan-950/50 dark:to-slate-900">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-800 dark:text-cyan-200">
                    Continue where you left off
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-slate-950 dark:text-white">
                    {resumeLesson.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {resumeLesson.academy_weeks?.academy_courses?.title ||
                      "Your course"}{" "}
                    · Week {resumeLesson.academy_weeks?.week_number ?? "—"}
                  </p>
                </div>
                <Link
                  className="button-primary inline-flex min-h-11 items-center justify-center"
                  to={`/academy/practice?lesson=${encodeURIComponent(resumeLesson.id)}&session=${encodeURIComponent(resumeSession.id)}`}
                >
                  Resume practice
                </Link>
              </div>
            </section>
          )}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-950/50 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">
                  Lesson exercises
                </p>
                <h2 className="mt-1 text-xl font-bold">Choose a lesson</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Practice a lesson from your enrolled course. Your results are
                  saved to your learning progress.
                </p>
              </div>
              <label className="label w-full sm:max-w-xs">
                Find a lesson
                <input
                  className="field mt-1"
                  type="search"
                  value={lessonSearch}
                  onChange={(event) => setLessonSearch(event.target.value)}
                  placeholder="Search lessons"
                />
              </label>
            </div>
            <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredHubLessons.map((lesson) => {
                const isLocked = lesson.status === "locked";
                const questionCount = practiceCounts[lesson.id] ?? 0;
                return (
                  <article
                    key={lesson.id}
                    className="flex flex-col rounded-xl border border-slate-200 p-4 transition hover:border-cyan-300 hover:shadow-sm dark:border-slate-700 dark:hover:border-cyan-800"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                        {lesson.academy_weeks?.academy_courses?.language === "cpp"
                          ? "C++"
                          : lesson.academy_weeks?.academy_courses?.language === "shell"
                            ? "Terminal"
                            : "Python"}
                      </span>
                      <span className="text-xs text-slate-500">
                        Week {lesson.academy_weeks?.week_number ?? "—"} · Lesson{" "}
                        {lesson.lesson_number ?? "—"}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-bold text-slate-950 dark:text-white">
                      {lesson.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {lesson.academy_weeks?.academy_courses?.title ||
                        "Your course"}
                    </p>
                    <p className="mt-3 text-xs font-medium text-slate-500">
                      {practiceCountError
                        ? "Question availability could not be checked"
                        : questionCount
                        ? `${questionCount} practice question${questionCount === 1 ? "" : "s"}`
                        : "Practice questions not available yet"}
                      {lesson.status === "completed" && " · Completed"}
                      {lesson.status === "in-progress" && " · In progress"}
                    </p>
                    {isLocked ? (
                      <button
                        className="button-secondary mt-4 w-full opacity-60"
                        type="button"
                        disabled
                      >
                        Complete earlier lessons first
                      </button>
                    ) : !questionCount && !practiceCountError ? (
                      <button
                        className="button-secondary mt-4 w-full opacity-60"
                        type="button"
                        disabled
                      >
                        Practice questions coming soon
                      </button>
                    ) : (
                      <Link
                        className="button-secondary mt-4 inline-flex min-h-11 w-full items-center justify-center"
                        to={`/academy/practice?lesson=${encodeURIComponent(lesson.id)}`}
                      >
                        {lesson.status === "completed"
                          ? "Practice again"
                          : lesson.status === "in-progress"
                            ? "Continue lesson practice"
                            : "Start lesson practice"}
                      </Link>
                    )}
                  </article>
                );
              })}
              {!filteredHubLessons.length && (
                <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300 sm:col-span-2 xl:col-span-3">
                  {lessonSearch
                    ? "No lessons match your search."
                    : "No lessons are available in your course yet."}
                </p>
              )}
            </div>
          </section>

        </div>
      )}
      {offline && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Offline practice mode. Code runs on this device. Official practice results are checked after reconnecting.
        </p>
      )}
      {draftSaveState === "saved" && (
        <p role="status" className="text-sm text-slate-500">
          Your practice answers and code are saved on this device.
        </p>
      )}
      {draftSaveState === "error" && (
        <p role="alert" className="text-sm text-amber-700">
          Your practice answers could not be saved on this device. Keep this page open until they are submitted.
        </p>
      )}
      {state === "loading" &&
        (selectedLessonId ? (
          <p role="status" className="rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
            Loading prepared practice questions for this lesson.
          </p>
        ) : null)}
      {state === "unconfigured" && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Connect Supabase to load practice exercises.
        </p>
      )}
      {state === "error" && (
        <p
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700"
        >
          {friendlyError(
            loadError,
            "Practice exercises could not be loaded.",
          )}
        </p>
      )}
      {state === "course-mismatch" && (
        <section
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <p>
            This lesson is not part of your currently enrolled course. Open your
            lessons and choose a lesson from that course.
          </p>
          <Link to="/academy/lessons" className="button-primary mt-4 inline-flex">
            Open my lessons
          </Link>
        </section>
      )}
      {state === "locked-offline" && (
        <p
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
        >
          This lesson was locked when the offline pack was downloaded. Reconnect
          and sync progress before opening its practice.
        </p>
      )}
      {advanceNotice && (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          {advanceNotice}
        </p>
      )}
      {state === "ready" && visibleExercises.length === 0 && (
        selectedLessonId ? (
          <AcademyConnectionState
            online={network.online}
            slow={network.slow}
            title={
              network.online
                ? "No prepared questions are available"
                : "This practice session is not downloaded"
            }
            description={
              network.online
                ? "Ask your teacher to add practice questions for this lesson in the Academy question bank."
                : "Reconnect to load this lesson's saved practice questions. Previously saved practice sessions remain available from their session links."
            }
            onRetry={
              network.online
                ? () => setReloadToken((value) => value + 1)
                : undefined
            }
          >
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                to="/academy/lessons"
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300"
              >
                Continue lessons
              </Link>
              <Link
                to="/academy/materials"
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:text-amber-100 dark:hover:bg-amber-900/40"
              >
                Browse materials
              </Link>
            </div>
          </AcademyConnectionState>
        ) : null
      )}
      {visibleExercises.map((exercise) => (
        <article
          key={exercise.id}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <ProtectedContent>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              {exercise.academy_lessons?.title} ·{" "}
              {DIFFICULTY_LABELS[exercise.difficulty] || exercise.difficulty}
            </p>
            <p className="mt-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
              Question {visibleExercises.indexOf(exercise) + 1} of{" "}
              {visibleExercises.length}
            </p>
            <h2 className="mt-2 text-xl font-bold">{exercise.title}</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
              {exercise.instructions}
            </p>
          </ProtectedContent>
          {exercise.question_type === "programming" ? (
            exercise.language === "cpp" ? (
              <CppEditor
                starterCode={exercise.starter_code}
                code={codeDrafts[exercise.id]}
                onCodeChange={(code) =>
                  setCodeDrafts((current) => ({
                    ...current,
                    [exercise.id]: code,
                  }))
                }
              />
            ) : (
              <PythonEditor
                starterCode={exercise.starter_code}
                code={codeDrafts[exercise.id]}
                onCodeChange={(code) =>
                  setCodeDrafts((current) => ({
                    ...current,
                    [exercise.id]: code,
                  }))
                }
              />
            )
          ) : (
            <div className="space-y-4">
              {exercise.question_type === "short_answer" ? (
                <input
                  className="field"
                  value={answers[exercise.id] || ""}
                  onChange={(event) =>
                    updateAnswer(exercise.id, event.target.value)
                  }
                  placeholder="Type your answer"
                  aria-label={`Answer for ${exercise.title}`}
                />
              ) : (
                <div className="grid gap-2">
                  {(choicesByExercise.get(exercise.id) || []).map((choice, index) => {
                    const value =
                      typeof choice === "string" ? choice : choice.value;
                    const label =
                      typeof choice === "string" ? choice : choice.label;
                    return (
                      <label
                        key={value}
                        className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                      >
                        <input
                          type="radio"
                          name={`exercise-${exercise.id}`}
                          value={value}
                          checked={answers[exercise.id] === value}
                          onChange={(event) =>
                            updateAnswer(exercise.id, event.target.value)
                          }
                        />
                        {exercise.question_type === "multiple_choice" && (
                          <span className="font-bold text-slate-500 dark:text-slate-400">
                            {String.fromCharCode(65 + index)}.
                          </span>
                        )}
                        <span>{label}</span>
                      </label>
                    );
                  })}
                </div>
              )}
              <button
                className="button-primary"
                type="button"
                onClick={() => submitAnswer(exercise.id)}
                disabled={submitting === exercise.id || !answers[exercise.id]}
              >
                {submitting === exercise.id ? "Scoring..." : "Submit answer"}
              </button>
               {results[exercise.id]?.pending && (
                 <p role="status" className="text-sm text-amber-700">
                   Provisional result: your answer is saved on this device.
                   Official checking will finish when the service is available.
                 </p>
               )}
               {results[exercise.id]?.error && (
                <p role="alert" className="text-sm text-red-600">
                  {results[exercise.id].error}
                </p>
              )}
              {results[exercise.id] &&
                !results[exercise.id].error &&
                !results[exercise.id].pending && (
                <p
                  role="status"
                  className={`text-sm font-semibold ${
                    Number(results[exercise.id].passed) > 0 ||
                    (Number(results[exercise.id].max_score) > 0 &&
                      Number(results[exercise.id].score) >=
                        Number(results[exercise.id].max_score))
                      ? "text-emerald-600"
                      : "text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {Number(results[exercise.id].passed) > 0 ||
                  (Number(results[exercise.id].max_score) > 0 &&
                    Number(results[exercise.id].score) >=
                      Number(results[exercise.id].max_score))
                    ? "Correct"
                    : results[exercise.id].feedback
                      ? "Not correct. Review the explanation below."
                      : "Not correct yet. Try again."}{" "}
                  Score: {results[exercise.id].score} / {results[exercise.id].max_score}
                </p>
              )}
              {results[exercise.id]?.feedback?.explanation && (
                <section className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-950 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-100">
                  <h3 className="font-bold">Explanation</h3>
                  <p className="mt-1">
                    {results[exercise.id].feedback.explanation}
                  </p>
                </section>
              )}
              {results[exercise.id]?.feedbackError && (
                <p role="status" className="text-sm text-amber-700 dark:text-amber-300">
                  Your answer was scored, but{" "}
                  {results[exercise.id].feedbackError}
                </p>
              )}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
