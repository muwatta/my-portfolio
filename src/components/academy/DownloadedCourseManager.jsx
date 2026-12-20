import { useState } from "react";
import { useAcademyAuth } from "../../hooks/useAcademyAuth";
import {
  getAcademyAssignment,
  getAcademyAssignments,
  getAcademyCourseMaterials,
  getAcademyExercises,
  getAcademyLesson,
  getAcademyLessons,
  getAcademyStudentOverview,
  isAcademyLessonUnlocked,
} from "../../lib/academy";
import {
  ACADEMY_LESSON_PACK_VERSION,
  cacheAcademyLessonPack,
  cacheAcademySnapshot,
  getAcademyLessonPack,
} from "../../lib/academyOffline";
import {
  getOfflineRecord,
  OFFLINE_STORES,
} from "../../lib/offlineStore";

const formatBytes = (bytes) => {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const bytesFor = (value) => {
  try {
    return new Blob([JSON.stringify(value)]).size;
  } catch {
    return JSON.stringify(value).length;
  }
};

export default function DownloadedCourseManager({ course, week }) {
  const { user } = useAcademyAuth();
  const [status, setStatus] = useState("idle");
  const [notice, setNotice] = useState("");
  const [progress, setProgress] = useState(0);
  const [size, setSize] = useState("");
  const [lessonResults, setLessonResults] = useState([]);
  const label = week ? `Download Week ${week.week_number}` : "Download for Offline Use";
  const approximateSize = week
    ? `${Math.max(1, Math.ceil((week.lessons?.length || 1) * 0.02))} MB estimated before download.`
    : "Approximate size is calculated after content is prepared.";

  async function download() {
    if (!course?.id || !user?.id) return;
    setStatus("downloading");
    setProgress(5);
    setLessonResults([]);
    setNotice("Connecting to Academy and preparing your offline pack...");
    try {
      if (!navigator.onLine) {
        throw new Error("Connect to the internet before preparing an offline pack.");
      }
      setProgress(20);
      const [lessonsOutcome, exercisesOutcome, assignmentsOutcome, overviewOutcome, materialsOutcome] =
        await Promise.allSettled([
          getAcademyLessons(user.id),
          getAcademyExercises(user.id),
          getAcademyAssignments(user.id),
          getAcademyStudentOverview(user.id),
          getAcademyCourseMaterials(course.id),
        ]);
      if (lessonsOutcome.status === "rejected" || lessonsOutcome.value?.error) {
        throw (
          lessonsOutcome.value?.error ??
          new Error("Lessons could not be loaded. Check your connection and try again.")
        );
      }
      const lessonsResult = lessonsOutcome.value;
      setProgress(45);
      const exercisesResult =
        exercisesOutcome.status === "fulfilled" ? exercisesOutcome.value : { data: [] };
      const assignmentsResult =
        assignmentsOutcome.status === "fulfilled" ? assignmentsOutcome.value : { data: [] };
      const overviewResult =
        overviewOutcome.status === "fulfilled" ? overviewOutcome.value : { data: null };
      const materialsResult =
        materialsOutcome.status === "fulfilled" ? materialsOutcome.value : { data: [] };
      const lessons = week
        ? (lessonsResult.data ?? []).filter(
            (lesson) =>
              lesson.academy_weeks?.academy_courses?.id === course.id &&
              lesson.academy_weeks?.week_number === week.week_number,
          )
        : (lessonsResult.data ?? []).filter(
            (lesson) => lesson.academy_weeks?.academy_courses?.id === course.id,
          );
      if (!lessons.length) {
        throw new Error("No published lessons were found for this download.");
      }
      const id = week
        ? `week:${course.id}:${week.week_number}`
        : `course:${course.id}`;
      const metadataId = `download:${id}`;
      const previousMetadata = await getOfflineRecord(
        OFFLINE_STORES.metadata,
        user.id,
        metadataId,
      );
      const retryIds =
        previousMetadata?.status === "partial"
          ? new Set(previousMetadata.failedLessonIds ?? [])
          : null;
      const lessonsToDownload = retryIds
        ? lessons.filter((lesson) => retryIds.has(lesson.id))
        : lessons;
      const completedLessonIds = new Set(
        retryIds ? previousMetadata.completedLessonIds ?? [] : [],
      );
      const unlockedByLesson = new Map();
      if (retryIds) {
        await Promise.all(
          [...completedLessonIds].map(async (lessonId) => {
            const pack = await getAcademyLessonPack(user.id, lessonId);
            if (pack) {
              unlockedByLesson.set(
                lessonId,
                pack.unlockedAtDownload === true,
              );
            }
          }),
        );
      }
      const results = retryIds
        ? lessons
            .filter((lesson) => completedLessonIds.has(lesson.id))
            .map((lesson) => ({
              lessonId: lesson.id,
              title: lesson.title,
              status: "success",
            }))
        : [];
      setLessonResults(results);
      const downloadedAt = new Date().toISOString();
      const sizeBytes = bytesFor({ course, week: week ?? null, lessons });
      setSize(`${formatBytes(sizeBytes)} of learning content`);

      for (let index = 0; index < lessonsToDownload.length; index += 1) {
        const lesson = lessonsToDownload[index];
        try {
          const [detailResult, unlockResult] = await Promise.all([
            getAcademyLesson(lesson.id, user.id),
            isAcademyLessonUnlocked(lesson.id, user.id),
          ]);
          if (detailResult.error || !detailResult.data) {
            throw detailResult.error ?? new Error("Lesson details could not be loaded.");
          }
          if (unlockResult.error || unlockResult.data === null) {
            throw unlockResult.error ?? new Error("Lesson access could not be verified.");
          }
          await cacheAcademyLessonPack(user.id, lesson.id, {
            ...detailResult.data,
            packVersion: ACADEMY_LESSON_PACK_VERSION,
            downloadedAt,
            unlockedAtDownload: unlockResult.data === true,
          });
          unlockedByLesson.set(lesson.id, unlockResult.data === true);
          completedLessonIds.add(lesson.id);
          results.push({ lessonId: lesson.id, title: lesson.title, status: "success" });
        } catch (error) {
          results.push({
            lessonId: lesson.id,
            title: lesson.title,
            status: "failed",
            error: error?.message || "Lesson pack could not be saved.",
          });
        }
        setLessonResults((current) => [...current, results[results.length - 1]]);
        setProgress(
          45 +
            Math.round(((index + 1) / lessonsToDownload.length) * 35),
        );
        await cacheAcademySnapshot(user.id, OFFLINE_STORES.metadata, metadataId, {
          status: results.some((result) => result.status === "failed")
            ? "partial"
            : "downloading",
          scope: week ? "week" : "course",
          sizeBytes,
          completedLessonIds: [...completedLessonIds],
          unlockedLessonIds: [...unlockedByLesson]
            .filter(([, unlocked]) => unlocked)
            .map(([lessonId]) => lessonId),
          lockedLessonIds: [...unlockedByLesson]
            .filter(([, unlocked]) => !unlocked)
            .map(([lessonId]) => lessonId),
          failedLessonIds: [
            ...(retryIds
              ? previousMetadata.failedLessonIds.filter(
                  (failedId) => !completedLessonIds.has(failedId),
                )
              : []),
            ...results
              .filter((result) => result.status === "failed")
              .map((result) => result.lessonId),
          ],
        });
      }

      const failedLessonIds = [
        ...(retryIds
          ? previousMetadata.failedLessonIds.filter(
              (failedId) => !completedLessonIds.has(failedId),
            )
          : []),
        ...results
          .filter((result) => result.status === "failed")
          .map((result) => result.lessonId),
      ];
      if (failedLessonIds.length) {
        await cacheAcademySnapshot(user.id, OFFLINE_STORES.metadata, metadataId, {
          status: "partial",
          scope: week ? "week" : "course",
          sizeBytes,
          completedLessonIds: [...completedLessonIds],
          unlockedLessonIds: [...unlockedByLesson]
            .filter(([, unlocked]) => unlocked)
            .map(([lessonId]) => lessonId),
          lockedLessonIds: [...unlockedByLesson]
            .filter(([, unlocked]) => !unlocked)
            .map(([lessonId]) => lessonId),
          failedLessonIds: [...new Set(failedLessonIds)],
        });
        setProgress(100);
        setStatus("partial");
        setNotice(
          `${failedLessonIds.length} lesson pack${failedLessonIds.length === 1 ? "" : "s"} failed. Successful lessons are saved; retry to download only the failed lessons.`,
        );
        return;
      }
      const assignmentDetails = await Promise.allSettled(
        (assignmentsResult.data ?? []).map((assignment) =>
          getAcademyAssignment(assignment.id, user.id),
        ),
      );
      const assignments = assignmentDetails
        .map((outcome, index) =>
          outcome.status === "fulfilled" && outcome.value?.data
            ? outcome.value.data
            : assignmentsResult.data[index],
        )
        .filter(Boolean);
      setProgress(60);
      const payload = {
        course,
        week: week ?? null,
        lessons: lessons.map((lesson) => ({
          ...lesson,
          status: lesson.status === "completed"
            ? "completed"
            : lesson.status === "in-progress"
              ? "in-progress"
              : unlockedByLesson.get(lesson.id)
                ? "available"
                : "locked",
        })),
        exercises: exercisesResult.data ?? [],
        assignments,
        materials: materialsResult.data ?? [],
        downloadedAt,
      };
      setSize(`${formatBytes(bytesFor(payload))} of learning content`);
      setProgress(85);
      await Promise.all([
        cacheAcademySnapshot(user.id, OFFLINE_STORES.courses, id, payload),
        cacheAcademySnapshot(user.id, OFFLINE_STORES.courses, "list:courses", [course]),
        cacheAcademySnapshot(user.id, OFFLINE_STORES.progress, "overview", overviewResult.data ?? null),
        cacheAcademySnapshot(
          user.id,
          OFFLINE_STORES.lessons,
          "list:lessons",
          lessonsResult.data?.map((lesson) => ({
            ...lesson,
            status: lesson.status === "completed"
              ? "completed"
              : lesson.status === "in-progress"
                ? "in-progress"
                : unlockedByLesson.get(lesson.id)
                  ? "available"
                  : "locked",
          })) ?? [],
        ),
        cacheAcademySnapshot(user.id, OFFLINE_STORES.exercises, "list:exercises", exercisesResult.data ?? []),
        cacheAcademySnapshot(user.id, OFFLINE_STORES.assignments, `course:${course.id}`, assignments),
        cacheAcademySnapshot(user.id, OFFLINE_STORES.materials, "list:materials", materialsResult.data ?? []),
        ...payload.exercises.map((exercise) =>
          cacheAcademySnapshot(user.id, OFFLINE_STORES.exercises, exercise.id, exercise),
        ),
        ...payload.assignments.map((assignment) =>
          cacheAcademySnapshot(
            user.id,
            OFFLINE_STORES.assignments,
            `course:${course.id}:${assignment.id}`,
            assignment,
          ),
        ),
      ]);
      await cacheAcademySnapshot(user.id, OFFLINE_STORES.metadata, metadataId, {
        sizeBytes: bytesFor(payload),
        downloadedAt,
        scope: week ? "week" : "course",
        status: "ready",
        completedLessonIds: [...completedLessonIds],
        unlockedLessonIds: [...unlockedByLesson]
          .filter(([, unlocked]) => unlocked)
          .map(([lessonId]) => lessonId),
        lockedLessonIds: [...unlockedByLesson]
          .filter(([, unlocked]) => !unlocked)
          .map(([lessonId]) => lessonId),
        failedLessonIds: [],
      });
      setProgress(100);
      setStatus("ready");
      setNotice("Download complete. This content is now available offline on this device.");
    } catch (error) {
      setStatus("error");
      setProgress(0);
      setNotice(
        error?.message ||
          "Download failed. Check your connection, keep this page open, and try again.",
      );
    }
  }

  const userIdForDownload = user?.id;
  if (!userIdForDownload) return null;

  return (
    <div className="mt-4 space-y-2">
      <button
        type="button"
        className="button-secondary w-full justify-center"
        onClick={download}
        disabled={status === "downloading"}
        aria-busy={status === "downloading"}
      >
        {status === "downloading"
          ? `Preparing download... ${progress}%`
          : status === "partial"
            ? "Retry failed lessons"
          : status === "error"
            ? "Try download again"
            : status === "ready"
              ? "Download again"
              : label}
      </button>
      {status === "downloading" && (
        <div
          className="h-2 overflow-hidden rounded-full bg-surface-muted"
          role="progressbar"
          aria-label="Offline download progress"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={progress}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {status === "downloading"
          ? "Fetching lessons, practice, assignments, and materials. Keep this page open."
          : size || approximateSize}
      </p>
      {notice && (
        <p
          role={status === "error" ? "alert" : "status"}
          className={
            status === "error"
              ? "text-xs text-red-700 dark:text-red-300"
              : status === "ready"
                ? "text-xs font-semibold text-success"
                : "text-xs text-slate-600 dark:text-slate-300"
          }
        >
          {notice}
        </p>
      )}
      {lessonResults.length > 0 && (
        <ul className="space-y-1 text-xs" aria-label="Lesson pack download results">
          {lessonResults.map((result) => (
            <li
              key={result.lessonId}
              className={
                result.status === "success"
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-red-700 dark:text-red-300"
              }
            >
              {result.title}:{" "}
              {result.status === "success" ? "saved" : result.error}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
