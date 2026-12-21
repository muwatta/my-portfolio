import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/offlineStore", () => ({
  OFFLINE_STORES: {
    assignments: "assignments",
    lessons: "lessons",
    progress: "progress",
  },
  getOfflineRecord: vi.fn(),
  putOfflineRecord: vi.fn(),
}));

const { getOfflineRecord, putOfflineRecord } = await import("../lib/offlineStore");
const {
  fetchWithOfflineFallback,
  getOfflineNextLesson,
  isAcademyNetworkError,
  saveOptimisticAcademyLessonProgress,
  rollbackOptimisticAcademyLessonProgress,
} = await import("../lib/academyOffline");

describe("fetchWithOfflineFallback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });
    getOfflineRecord.mockResolvedValue(null);
    putOfflineRecord.mockResolvedValue(undefined);
  });

  it("preserves an online query error when there is no cached snapshot", async () => {
    const queryError = { code: "PGRST200", message: "Relationship not found" };
    const result = await fetchWithOfflineFallback({
      userId: "student-1",
      store: "assignments",
      id: "assignment-1",
      fetcher: async () => ({ data: null, error: queryError, configured: true }),
    });

    expect(result.error).toBe(queryError);
    expect(result.offline).toBe(false);
  });

  it("uses an offline snapshot after an online query error", async () => {
    getOfflineRecord.mockResolvedValue({ id: "assignment-1", title: "Cached" });
    const result = await fetchWithOfflineFallback({
      userId: "student-1",
      store: "assignments",
      id: "assignment-1",
      fetcher: async () => ({
        data: null,
        error: new Error("Query failed"),
        configured: true,
      }),
    });

    expect(result.data).toEqual({ id: "assignment-1", title: "Cached" });
    expect(result.error).toBeNull();
    expect(result.offline).toBe(true);
  });

  it("preserves a thrown online error when no snapshot is available", async () => {
    const queryError = new Error("Request rejected");
    const result = await fetchWithOfflineFallback({
      userId: "student-1",
      store: "assignments",
      id: "assignment-1",
      fetcher: async () => {
        throw queryError;
      },
    });

    expect(result.error).toBe(queryError);
    expect(result.offline).toBe(false);
  });
});

describe("offline lesson fallback error classification", () => {
  it("uses lesson packs only for network failures, not server validation errors", () => {
    expect(isAcademyNetworkError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isAcademyNetworkError({ message: "Network connection lost" })).toBe(true);
    expect(isAcademyNetworkError({ status: 422, message: "Invalid lesson" })).toBe(false);
    expect(isAcademyNetworkError({ status: 503, message: "Service unavailable" })).toBe(false);
  });
});

describe("optimistic lesson progress", () => {
  it("uses the next lesson pack's download-time unlock snapshot", async () => {
    const records = new Map([
      [
        "lessons:student-1:list:lessons",
        [
          { id: "lesson-1", course_id: "course-1", lesson_number: 1 },
          { id: "lesson-2", course_id: "course-1", lesson_number: 2 },
        ],
      ],
      [
        "lessons:student-1:pack:lesson-2",
        { id: "lesson-2", unlockedAtDownload: false },
      ],
    ]);
    getOfflineRecord.mockImplementation(
      async (store, userId, id) => records.get(`${store}:${userId}:${id}`) ?? null,
    );

    const locked = await getOfflineNextLesson("student-1", {
      id: "lesson-1",
      course_id: "course-1",
    });

    expect(locked).toMatchObject({
      lesson: { id: "lesson-2" },
      found: true,
      unlocked: false,
    });

    records.set("lessons:student-1:pack:lesson-2", {
      id: "lesson-2",
      unlockedAtDownload: true,
    });
    const unlocked = await getOfflineNextLesson("student-1", {
      id: "lesson-1",
      course_id: "course-1",
    });

    expect(unlocked.unlocked).toBe(true);
  });

  it("persists local progress and rolls back a rejected completion without unlocking lessons", async () => {
    const records = new Map([
      [
        "lessons:student-1:list:lessons",
        [
          { id: "lesson-1", status: "available" },
          { id: "lesson-2", status: "locked" },
        ],
      ],
    ]);
    getOfflineRecord.mockImplementation(
      async (store, userId, id) => records.get(`${store}:${userId}:${id}`) ?? null,
    );
    putOfflineRecord.mockImplementation(async (store, userId, id, data) => {
      records.set(`${store}:${userId}:${id}`, data);
    });

    await saveOptimisticAcademyLessonProgress(
      "student-1",
      "lesson-1",
      "start-op",
      { started_at: "2026-10-09T10:00:00.000Z" },
      {},
    );
    const optimistic = await saveOptimisticAcademyLessonProgress(
      "student-1",
      "lesson-1",
      "complete-op",
      { completed_at: "2026-10-09T10:01:00.000Z" },
    );

    expect(optimistic.progress).toMatchObject({
      started_at: "2026-10-09T10:00:00.000Z",
      completed_at: "2026-10-09T10:01:00.000Z",
    });
    expect(records.get("lessons:student-1:list:lessons")[0].status).toBe(
      "completed",
    );
    expect(records.get("lessons:student-1:list:lessons")[1].status).toBe(
      "locked",
    );

    const rolledBack = await rollbackOptimisticAcademyLessonProgress(
      "student-1",
      "lesson-1",
      "complete-op",
      "The server rejected lesson completion.",
    );

    expect(rolledBack.progress).toEqual({
      started_at: "2026-10-09T10:00:00.000Z",
    });
    expect(rolledBack.syncError).toBe("The server rejected lesson completion.");
    expect(records.get("lessons:student-1:list:lessons")[0].status).toBe(
      "in-progress",
    );
    expect(records.get("lessons:student-1:list:lessons")[1].status).toBe(
      "locked",
    );
  });
});
