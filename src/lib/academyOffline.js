import {
  OFFLINE_STORES,
  getOfflineRecord,
  putOfflineRecord,
} from "./offlineStore";

const listId = (name) => `list:${name}`;

async function getOfflineResult(userId, store, id, allowEmpty, fetchError = null) {
  const cached = await getOfflineRecord(store, userId, id ?? listId(store));
  if (cached !== null && (allowEmpty || cached.length)) {
    return {
      data: cached,
      error: null,
      configured: true,
      offline: true,
    };
  }
  return {
    data: null,
    error:
      fetchError ??
      new Error("This content has not been downloaded for offline use."),
    configured: true,
    offline: !fetchError,
  };
}

export async function fetchWithOfflineFallback({
  userId,
  store,
  id,
  fetcher,
  allowEmpty = true,
}) {
  const online = typeof navigator === "undefined" || navigator.onLine;
  if (online) {
    try {
      const result = await fetcher();
      if (!result?.error && result?.data !== undefined) {
        try {
          await putOfflineRecord(store, userId, id ?? listId(store), result.data);
        } catch {
          return { ...result, offline: false };
        }
        return { ...result, offline: false };
      }
      if (!result?.error) return { ...result, offline: false };
      return getOfflineResult(userId, store, id, allowEmpty, result.error);
    } catch (error) {
      return getOfflineResult(userId, store, id, allowEmpty, error);
    }
  }

  return getOfflineResult(userId, store, id, allowEmpty);
}

export async function cacheAcademySnapshot(userId, store, id, data) {
  return putOfflineRecord(store, userId, id ?? listId(store), data);
}

export function getOfflineCourseSnapshotId(courseId) {
  return `course:${courseId}`;
}

export function getOfflineWeekSnapshotId(courseId, weekId) {
  return `week:${courseId}:${weekId}`;
}

export const academyOfflineStores = OFFLINE_STORES;

export const ACADEMY_LESSON_PACK_VERSION = 1;

export function isAcademyNetworkError(error) {
  const status = Number(error?.statusCode ?? error?.status ?? 0);
  if (status >= 400) return false;
  return (
    error instanceof TypeError ||
    /network|failed to fetch|load failed|connection|timed out|timeout|networkerror/i.test(
      String(error?.message ?? error ?? ""),
    )
  );
}

export function getAcademyLessonPack(userId, lessonId) {
  return getOfflineRecord(
    OFFLINE_STORES.lessons,
    userId,
    `pack:${lessonId}`,
  );
}

export async function getOfflineNextLesson(userId, currentLesson) {
  const cachedLessons = await getOfflineRecord(
    OFFLINE_STORES.lessons,
    userId,
    "list:lessons",
  );
  const courseId =
    currentLesson.academy_weeks?.academy_courses?.id || currentLesson.course_id;
  if (!courseId || !Array.isArray(cachedLessons)) {
    return { lesson: null, found: false, unlocked: false };
  }
  const courseLessons = cachedLessons
    .filter(
      (lesson) =>
        (lesson.academy_weeks?.academy_courses?.id || lesson.course_id) ===
        courseId,
    )
    .sort(
      (left, right) =>
        Number(left.academy_weeks?.week_number || 0) -
          Number(right.academy_weeks?.week_number || 0) ||
        Number(left.lesson_number || 0) - Number(right.lesson_number || 0),
    );
  const currentIndex = courseLessons.findIndex(
    (lesson) => lesson.id === currentLesson.id,
  );
  const lesson = currentIndex >= 0 ? courseLessons[currentIndex + 1] : null;
  if (!lesson) return { lesson: null, found: false, unlocked: false };
  const pack = await getAcademyLessonPack(userId, lesson.id);
  return {
    lesson,
    found: true,
    unlocked: Boolean(pack?.unlockedAtDownload),
  };
}

export function cacheAcademyLessonPack(userId, lessonId, payload) {
  return putOfflineRecord(
    OFFLINE_STORES.lessons,
    userId,
    `pack:${lessonId}`,
    payload,
  );
}

const lessonProgressId = (lessonId) => `lesson:${lessonId}`;

function applyLessonProgress(confirmedProgress, operations) {
  return operations.reduce(
    (progress, operation) => ({ ...progress, ...operation.patch }),
    confirmedProgress ?? {},
  );
}

async function saveLessonProgressSnapshot(userId, lessonId, record) {
  await putOfflineRecord(
    OFFLINE_STORES.progress,
    userId,
    lessonProgressId(lessonId),
    record,
  );
  const cachedLessons = await getOfflineRecord(
    OFFLINE_STORES.lessons,
    userId,
    "list:lessons",
  );
  if (!Array.isArray(cachedLessons)) return;
  await putOfflineRecord(
    OFFLINE_STORES.lessons,
    userId,
    "list:lessons",
    cachedLessons.map((lesson) => {
      if (lesson.id !== lessonId) return lesson;
      return {
        ...lesson,
        progress: record.progress,
        status:
          lesson.status === "locked"
            ? "locked"
            : record.progress?.completed_at
              ? "completed"
              : record.progress?.started_at
                ? "in-progress"
                : lesson.status,
      };
    }),
  );
}

export async function getAcademyLessonProgress(userId, lessonId) {
  const localProgress = await getOfflineRecord(
    OFFLINE_STORES.progress,
    userId,
    lessonProgressId(lessonId),
  );
  if (localProgress) return localProgress;
  const pack = await getAcademyLessonPack(userId, lessonId);
  return {
    confirmedProgress: pack?.progress ?? null,
    progress: pack?.progress ?? null,
    optimisticOperations: [],
    syncError: null,
  };
}

export async function saveOptimisticAcademyLessonProgress(
  userId,
  lessonId,
  operationId,
  patch,
  initialProgress = null,
) {
  const previous = await getAcademyLessonProgress(userId, lessonId);
  const confirmedProgress =
    previous.confirmedProgress ?? previous.progress ?? initialProgress;
  const operations = (previous.optimisticOperations ?? []).filter(
    (operation) => operation.operationId !== operationId,
  );
  operations.push({ operationId, patch });
  const next = {
    confirmedProgress: confirmedProgress ?? null,
    optimisticOperations: operations,
    progress: applyLessonProgress(
      confirmedProgress,
      operations,
    ),
    syncError: null,
  };
  await saveLessonProgressSnapshot(userId, lessonId, next);
  return next;
}

export async function confirmOptimisticAcademyLessonProgress(
  userId,
  lessonId,
  operationId,
) {
  const current = await getAcademyLessonProgress(userId, lessonId);
  const operations = current.optimisticOperations ?? [];
  const operationIndex = operations.findIndex(
    (operation) => operation.operationId === operationId,
  );
  if (operationIndex < 0) return current;
  const confirmedProgress = applyLessonProgress(
    current.confirmedProgress,
    operations.slice(0, operationIndex + 1),
  );
  const remaining = operations.slice(operationIndex + 1);
  const next = {
    confirmedProgress,
    optimisticOperations: remaining,
    progress: applyLessonProgress(confirmedProgress, remaining),
    syncError: null,
  };
  await saveLessonProgressSnapshot(userId, lessonId, next);
  return next;
}

export async function rollbackOptimisticAcademyLessonProgress(
  userId,
  lessonId,
  operationId,
  reason,
) {
  const current = await getAcademyLessonProgress(userId, lessonId);
  const operations = current.optimisticOperations ?? [];
  const operationIndex = operations.findIndex(
    (operation) => operation.operationId === operationId,
  );
  const remaining =
    operationIndex < 0 ? operations : operations.slice(0, operationIndex);
  const next = {
    confirmedProgress: current.confirmedProgress ?? null,
    optimisticOperations: remaining,
    progress: applyLessonProgress(current.confirmedProgress, remaining),
    syncError: reason,
  };
  await saveLessonProgressSnapshot(userId, lessonId, next);
  return next;
}
