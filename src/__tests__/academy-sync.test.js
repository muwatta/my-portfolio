import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/offlineStore", () => ({
  OFFLINE_STORES: { syncQueue: "syncQueue" },
  claimOfflineRecord: vi.fn(),
  getOfflineRecords: vi.fn(),
  putOfflineRecord: vi.fn(),
  putOfflineRecordIfAbsent: vi.fn(),
}));

const {
  claimOfflineRecord,
  getOfflineRecords,
  putOfflineRecord,
  putOfflineRecordIfAbsent,
} = await import("../lib/offlineStore");
const {
  enqueueAcademyOperation,
  getPendingAcademyOperations,
  syncAcademyOperations,
  subscribeToAcademySync,
  retryFailedAcademyOperations,
  classifyAcademySyncFailure,
  startAcademySync,
  stopAcademyRetryTimers,
} = await import("../lib/academySync");

describe("offline operation synchronization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });
    claimOfflineRecord.mockImplementation(
      async (_store, userId, operationId, ownerId) => {
        const records = await getOfflineRecords("syncQueue", userId);
        const operation = records
          .map((record) => record.data)
          .find((record) => record.operationId === operationId);
        if (!operation || operation.status !== "pending") return null;
        const claimed = {
          ...operation,
          status: "syncing",
          syncOwner: ownerId,
          syncLeaseUntil: new Date(Date.now() + 60000).toISOString(),
        };
        await putOfflineRecord("syncQueue", userId, operationId, claimed);
        return claimed;
      },
    );
  });

  afterEach(() => {
    stopAcademyRetryTimers();
    vi.useRealTimers();
  });

  it("replays older queued operations before newer ones", async () => {
    getOfflineRecords.mockResolvedValue([
      {
        data: {
          operationId: "later",
          type: "assignment_submission",
          status: "pending",
          createdAt: "2026-10-09T10:02:00.000Z",
        },
      },
      {
        data: {
          operationId: "earlier",
          type: "assignment_submission",
          status: "pending",
          createdAt: "2026-10-09T10:01:00.000Z",
        },
      },
    ]);

    const operations = await getPendingAcademyOperations("student-1");

    expect(operations.map((operation) => operation.operationId)).toEqual([
      "earlier",
      "later",
    ]);
  });

  it("reports permanently failed work instead of a successful sync", async () => {
    let queue = [
      {
        data: {
          operationId: "operation-1",
          type: "assignment_submission",
          status: "pending",
          attempts: 4,
          createdAt: "2026-10-09T10:01:00.000Z",
        },
      },
    ];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, _id, data) => {
      queue = [{ data }];
    });
    const states = [];
    const unsubscribe = subscribeToAcademySync((state) => states.push(state));

    await syncAcademyOperations("student-1", {
      assignment_submission: async () => {
        throw new Error("Assignment is locked.");
      },
    });
    unsubscribe();

    expect(getOfflineRecords).toHaveBeenCalled();
    expect(claimOfflineRecord).toHaveBeenCalled();
    expect(states.at(-1)).toMatchObject({
      status: "failed",
      pending: 0,
      failed: 1,
    });
  });

  it("passes server-validated answers to the post-sync callback", async () => {
    const queue = [{
      data: {
        operationId: "answer-operation",
        userId: "student-1",
        type: "objective_answer",
        payload: {
          lessonId: "lesson-1",
          sessionId: "session-1",
          exerciseId: "exercise-1",
          studentId: "student-1",
        },
        status: "pending",
        attempts: 0,
        createdAt: "2026-10-09T10:01:00.000Z",
      },
    }];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, _id, data) => {
      queue[0] = { data };
    });
    const result = { passed: 1, score: 1, max_score: 1 };
    const onOperationSynced = vi.fn();

    await syncAcademyOperations(
      "student-1",
      { objective_answer: async () => result },
      { onOperationSynced },
    );

    expect(onOperationSynced).toHaveBeenCalledWith(
      expect.objectContaining({ operationId: "answer-operation" }),
      "student-1",
      result,
    );
  });

  it("does not replay a later C++ week while an earlier submission is retrying", async () => {
    const first = {
      operationId: "week-1",
      type: "assignment_submission",
      status: "pending",
      attempts: 0,
      createdAt: "2026-10-09T10:01:00.000Z",
    };
    const second = {
      ...first,
      operationId: "week-2",
      createdAt: "2026-10-09T10:02:00.000Z",
    };
    let queue = [{ data: first }, { data: second }];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      queue = queue.map((record) =>
        record.data.operationId === id ? { data } : record,
      );
    });
    const submitWeek2 = vi.fn();

    await syncAcademyOperations("student-1", {
      assignment_submission: async (_payload, operation) => {
        if (operation.operationId === "week-1") {
          throw new Error("Temporary network failure.");
        }
        submitWeek2();
      },
    });

    expect(submitWeek2).not.toHaveBeenCalled();
    expect(queue[1].data.status).toBe("pending");
  });

  it("syncs different users independently when one user's operation is slow", async () => {
    const recordsByUser = new Map([
      ["student-1", [{
        data: {
          operationId: "student-1-operation",
          type: "lesson_complete",
          status: "pending",
          createdAt: "2026-10-09T10:01:00.000Z",
        },
      }]],
      ["student-2", [{
        data: {
          operationId: "student-2-operation",
          type: "lesson_complete",
          status: "pending",
          createdAt: "2026-10-09T10:01:00.000Z",
        },
      }]],
    ]);
    getOfflineRecords.mockImplementation(async (_store, userId) => [
      ...(recordsByUser.get(userId) ?? []),
    ]);
    putOfflineRecord.mockImplementation(async (_store, userId, id, data) => {
      recordsByUser.set(
        userId,
        (recordsByUser.get(userId) ?? []).map((record) =>
          record.data.operationId === id ? { data } : record,
        ),
      );
    });

    let releaseFirst;
    let markFirstStarted;
    const firstStarted = new Promise((resolve) => {
      markFirstStarted = resolve;
    });
    const firstGate = new Promise((resolve) => {
      releaseFirst = resolve;
    });
    const secondHandler = vi.fn();
    const firstSync = syncAcademyOperations("student-1", {
      lesson_complete: async () => {
        markFirstStarted();
        await firstGate;
      },
    });

    await firstStarted;
    await syncAcademyOperations("student-2", {
      lesson_complete: secondHandler,
    });
    releaseFirst();
    await firstSync;

    expect(secondHandler).toHaveBeenCalledOnce();
  });

  it("retries a transient failure after its backoff expires", async () => {
    let queue = [{
      data: {
        operationId: "retry-operation",
        type: "lesson_complete",
        status: "pending",
        attempts: 0,
        createdAt: "2026-10-09T10:01:00.000Z",
      },
    }];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      queue = queue.map((record) =>
        record.data.operationId === id ? { data } : record,
      );
    });
    await syncAcademyOperations("student-1", {
      lesson_complete: async () => {
        throw new Error("Temporary network failure.");
      },
    });
    expect(queue[0].data).toMatchObject({
      status: "pending",
      attempts: 1,
      permanent: false,
    });

    queue[0].data.nextRetryAt = new Date(Date.now() - 1000).toISOString();
    const retryHandler = vi.fn();
    await syncAcademyOperations("student-1", {
      lesson_complete: retryHandler,
    });

    expect(retryHandler).toHaveBeenCalledOnce();
    expect(queue[0].data.status).toBe("synced");
  });

  it("waits for lesson operations in order and leaves dependents pending", async () => {
    const queue = [
      {
        data: {
          operationId: "start",
          type: "lesson_start",
          payload: { lessonId: "lesson-1", studentId: "student-1" },
          status: "pending",
          attempts: 0,
          createdAt: "2026-10-09T10:01:00.000Z",
        },
      },
      {
        data: {
          operationId: "answer",
          type: "objective_answer",
          payload: { lessonId: "lesson-1", studentId: "student-1" },
          status: "pending",
          attempts: 0,
          createdAt: "2026-10-09T10:02:00.000Z",
        },
      },
      {
        data: {
          operationId: "complete",
          type: "lesson_complete",
          payload: { lessonId: "lesson-1", studentId: "student-1" },
          status: "pending",
          attempts: 0,
          createdAt: "2026-10-09T10:03:00.000Z",
        },
      },
    ];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      const record = queue.find((item) => item.data.operationId === id);
      if (record) record.data = data;
    });
    const replayOrder = [];
    const handlers = {
      lesson_start: vi.fn(async () => {
        replayOrder.push("start");
        throw Object.assign(new Error("Service unavailable"), { status: 503 });
      }),
      objective_answer: vi.fn(async () => replayOrder.push("answer")),
      lesson_complete: vi.fn(async () => replayOrder.push("complete")),
    };

    await syncAcademyOperations("student-1", handlers);
    expect(replayOrder).toEqual(["start"]);
    expect(queue.slice(1).map((record) => record.data.status)).toEqual([
      "pending",
      "pending",
    ]);

    queue[0].data.nextRetryAt = new Date(Date.now() - 1000).toISOString();
    handlers.lesson_start.mockImplementationOnce(async () =>
      replayOrder.push("start"),
    );
    await syncAcademyOperations("student-1", handlers);

    expect(replayOrder).toEqual(["start", "start", "answer", "complete"]);
    expect(queue.map((record) => record.data.status)).toEqual([
      "synced",
      "synced",
      "synced",
    ]);
  });

  it("does not replay a queued operation owned by another student", async () => {
    const queue = [{
      data: {
        operationId: "other-student-operation",
        type: "lesson_complete",
        payload: { lessonId: "lesson-1", studentId: "student-2" },
        status: "pending",
        attempts: 0,
        createdAt: "2026-10-09T10:01:00.000Z",
      },
    }];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, _id, data) => {
      queue[0] = { data };
    });
    const handler = vi.fn();

    await syncAcademyOperations("student-1", { lesson_complete: handler });

    expect(handler).not.toHaveBeenCalled();
    expect(queue[0].data).toMatchObject({
      status: "failed",
      permanent: true,
      failureCategory: "authorization",
    });
  });

  it("makes every 4xx failure permanent and surfaces replay rejections", async () => {
    const queue = [{
      data: {
        operationId: "invalid-operation",
        type: "lesson_complete",
        payload: { lessonId: "lesson-1", studentId: "student-1" },
        status: "pending",
        attempts: 0,
        createdAt: "2026-10-09T10:01:00.000Z",
      },
    }];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, _id, data) => {
      queue[0] = { data };
    });
    const rollback = vi.fn();
    const states = [];
    const unsubscribe = subscribeToAcademySync((state) => states.push(state));

    await syncAcademyOperations(
      "student-1",
      {
        lesson_complete: async () => {
          throw Object.assign(new Error("Lesson cannot be completed"), {
            status: 409,
          });
        },
      },
      { onPermanentFailure: rollback },
    );
    unsubscribe();

    expect(classifyAcademySyncFailure({ status: 409 })).toMatchObject({
      permanent: true,
    });
    expect(classifyAcademySyncFailure({ status: 408 })).toMatchObject({
      permanent: false,
    });
    expect(classifyAcademySyncFailure({ status: 429 })).toMatchObject({
      permanent: false,
    });
    expect(rollback).toHaveBeenCalledOnce();
    expect(queue[0].data).toMatchObject({
      status: "failed",
      permanent: true,
      failureCategory: "invalid",
      lastError: "Lesson cannot be completed",
    });
    expect(states.at(-1)).toMatchObject({ status: "failed", failed: 1 });
    expect(await retryFailedAcademyOperations("student-1")).toBe(0);
  });

  it("replays queued work again when the window reconnects", () => {
    const onRetry = vi.fn();
    const stop = startAcademySync(onRetry);

    window.dispatchEvent(new Event("online"));

    expect(onRetry).toHaveBeenCalledOnce();
    stop();
  });

  it("keeps later assignment submissions queued while an earlier one backs off", async () => {
    vi.useFakeTimers();
    const queue = [
      {
        data: {
          operationId: "week-1",
          type: "assignment_submission",
          status: "pending",
          attempts: 1,
          nextRetryAt: new Date(Date.now() + 60000).toISOString(),
          createdAt: "2026-10-09T10:01:00.000Z",
        },
      },
      {
        data: {
          operationId: "week-2",
          type: "assignment_submission",
          status: "pending",
          attempts: 0,
          createdAt: "2026-10-09T10:02:00.000Z",
        },
      },
    ];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      const record = queue.find((item) => item.data.operationId === id);
      if (record) record.data = data;
    });
    const submitAssignment = vi.fn();

    await syncAcademyOperations("student-1", {
      assignment_submission: submitAssignment,
    });

    expect(submitAssignment).not.toHaveBeenCalled();
    expect(queue.map((record) => record.data.status)).toEqual([
      "pending",
      "pending",
    ]);
  });

  it("automatically retries transient failures after their backoff", async () => {
    vi.useFakeTimers();
    const queue = [
      {
        data: {
          operationId: "retry-on-timer",
          type: "lesson_complete",
          status: "pending",
          attempts: 0,
          createdAt: "2026-10-09T10:01:00.000Z",
        },
      },
    ];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      const record = queue.find((item) => item.data.operationId === id);
      if (record) record.data = data;
    });
    const handler = vi
      .fn()
      .mockRejectedValueOnce(new Error("Temporary network failure."))
      .mockResolvedValue(undefined);

    await syncAcademyOperations("student-1", {
      lesson_complete: handler,
    });
    await vi.advanceTimersByTimeAsync(5000);

    expect(handler).toHaveBeenCalledTimes(2);
    expect(queue[0].data.status).toBe("synced");
  });

  it("does not replace or replay an operation enqueued twice with the same id", async () => {
    const stored = new Map();
    putOfflineRecordIfAbsent.mockImplementation(
      async (_store, userId, id, data) => {
        const key = `${userId}:${id}`;
        if (stored.has(key)) return false;
        stored.set(key, data);
        return true;
      },
    );
    const operation = {
      operationId: "stable-operation",
      type: "lesson_complete",
      payload: { lessonId: "lesson-1" },
    };

    await enqueueAcademyOperation("student-1", operation);
    await enqueueAcademyOperation("student-1", operation);
    await enqueueAcademyOperation("student-2", operation);

    expect(stored.size).toBe(2);
    expect(putOfflineRecordIfAbsent).toHaveBeenCalledTimes(3);
  });

  it("leaves later operations queued when the network drops mid-sync", async () => {
    const queue = [
      {
        data: {
          operationId: "first",
          type: "lesson_complete",
          status: "pending",
          createdAt: "2026-10-09T10:01:00.000Z",
        },
      },
      {
        data: {
          operationId: "second",
          type: "lesson_complete",
          status: "pending",
          createdAt: "2026-10-09T10:02:00.000Z",
        },
      },
    ];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      const record = queue.find((item) => item.data.operationId === id);
      if (record) record.data = data;
    });
    const completeSecond = vi.fn();

    await syncAcademyOperations("student-1", {
      lesson_complete: async (_payload, operation) => {
        if (operation.operationId === "first") {
          Object.defineProperty(navigator, "onLine", {
            configurable: true,
            value: false,
          });
        } else {
          completeSecond();
        }
      },
    });

    expect(queue[0].data.status).toBe("synced");
    expect(queue[1].data.status).toBe("pending");
    expect(completeSecond).not.toHaveBeenCalled();
  });

  it("does not sync queued work after the authenticated user changes", async () => {
    const queue = [{
      data: {
        operationId: "account-bound-operation",
        type: "lesson_complete",
        status: "pending",
        createdAt: "2026-10-09T10:01:00.000Z",
      },
    }];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      queue[0] = { data };
    });
    const handler = vi.fn();

    await syncAcademyOperations(
      "student-1",
      { lesson_complete: handler },
      { isSessionCurrent: async () => false },
    );

    expect(handler).not.toHaveBeenCalled();
    expect(queue[0].data).toMatchObject({
      status: "pending",
      syncOwner: null,
    });
  });

  it("blocks Assignment 2 until Assignment 1 succeeds after backoff", async () => {
    vi.useFakeTimers();
    const sequenceKey = "course:python";
    const queue = [
      {
        data: {
          operationId: "assignment-1",
          sequenceKey,
          type: "assignment_submission",
          status: "pending",
          attempts: 1,
          nextRetryAt: new Date(Date.now() + 2000).toISOString(),
          createdAt: "2026-10-09T10:01:00.000Z",
        },
      },
      {
        data: {
          operationId: "assignment-2",
          sequenceKey,
          type: "assignment_submission",
          status: "pending",
          attempts: 0,
          createdAt: "2026-10-09T10:02:00.000Z",
        },
      },
    ];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      const record = queue.find((item) => item.data.operationId === id);
      if (record) record.data = data;
    });
    const assignmentHandler = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(undefined);

    await syncAcademyOperations("student-1", {
      assignment_submission: assignmentHandler,
    });
    expect(assignmentHandler).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2500);
    expect(queue[0].data.status).toBe("synced");
    expect(queue[1].data.status).toBe("synced");
    expect(assignmentHandler).toHaveBeenCalledTimes(2);
  });

  it("processes separate courses independently", async () => {
    const python = {
      operationId: "python-1",
      sequenceKey: "course:python",
      type: "assignment_submission",
      status: "pending",
      createdAt: "2026-10-09T10:01:00.000Z",
    };
    const cpp = {
      operationId: "cpp-1",
      sequenceKey: "course:cpp",
      type: "assignment_submission",
      status: "pending",
      createdAt: "2026-10-09T10:02:00.000Z",
    };
    const queue = [{ data: python }, { data: cpp }];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      const record = queue.find((item) => item.data.operationId === id);
      if (record) record.data = data;
    });
    const handler = vi.fn();

    await syncAcademyOperations("student-1", {
      assignment_submission: handler,
    });

    expect(handler).toHaveBeenCalledTimes(2);
  });

  it("allows recovery only for transient failed operations", async () => {
    const queue = [
      {
        data: {
          operationId: "recoverable",
          status: "failed",
          permanent: false,
          failureCategory: "transient",
          attempts: 2,
          payload: { lessonId: "lesson-1" },
          lastError: "Network unavailable",
        },
      },
    ];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      const record = queue.find((item) => item.data.operationId === id);
      if (record) record.data = data;
    });

    expect(await retryFailedAcademyOperations("student-1")).toBe(1);
    expect(queue[0].data).toMatchObject({
      status: "pending",
      permanent: false,
      attempts: 0,
      payload: { lessonId: "lesson-1" },
      lastError: null,
    });
  });

  it("classifies network, authorization, missing and invalid failures deliberately", () => {
    expect(classifyAcademySyncFailure({ status: 503, message: "Unavailable" }))
      .toMatchObject({ permanent: false, category: "transient" });
    expect(classifyAcademySyncFailure({ status: 403, message: "Permission denied" }))
      .toMatchObject({ permanent: true, category: "authorization" });
    expect(classifyAcademySyncFailure({ status: 404, message: "Assignment not found" }))
      .toMatchObject({ permanent: true, category: "missing" });
    expect(classifyAcademySyncFailure({ status: 422, message: "Invalid payload" }))
      .toMatchObject({ permanent: true, category: "invalid" });
  });

  it("does not reset permanently invalid failures and preserves their payload", async () => {
    const payload = { assignmentId: "a-1", sourceCode: "print('ok')" };
    let queue = [
      {
        data: {
          operationId: "permanent-operation",
          type: "assignment_submission",
          status: "failed",
          permanent: true,
          failureCategory: "missing",
          attempts: 5,
          payload,
          lastError: "Assignment is locked.",
          createdAt: "2026-10-09T10:01:00.000Z",
        },
      },
    ];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      queue = queue.map((record) =>
        record.data.operationId === id ? { data } : record,
      );
    });

    const resetCount = await retryFailedAcademyOperations("student-1");

    expect(resetCount).toBe(0);
    expect(queue[0].data).toMatchObject({
      status: "failed",
      permanent: true,
      failureCategory: "missing",
      payload,
      lastError: "Assignment is locked.",
    });
  });

  it("allows a manual retry after automatic transient retries are exhausted", async () => {
    const queue = [{
      data: {
        operationId: "retry-limit-operation",
        type: "lesson_complete",
        status: "failed",
        permanent: true,
        failureCategory: "retry-limit",
        attempts: 5,
        payload: { lessonId: "lesson-1" },
        lastError: "Repeated timeout.",
      },
    }];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, _id, data) => {
      queue[0] = { data };
    });

    expect(await retryFailedAcademyOperations("student-1")).toBe(1);
    expect(queue[0].data).toMatchObject({
      status: "pending",
      permanent: false,
      failureCategory: "retry-limit",
      attempts: 0,
      lastError: null,
    });
  });

  it("coalesces duplicate sync requests for the same user", async () => {
    const queue = [{
      data: {
        operationId: "single-operation",
        type: "lesson_complete",
        status: "pending",
        createdAt: "2026-10-09T10:01:00.000Z",
      },
    }];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      queue[0] = { data };
    });
    let releaseHandler;
    const gate = new Promise((resolve) => {
      releaseHandler = resolve;
    });
    const handler = vi.fn(async () => gate);

    const first = syncAcademyOperations("student-1", {
      lesson_complete: handler,
    });
    const second = syncAcademyOperations("student-1", {
      lesson_complete: handler,
    });
    await Promise.resolve();
    releaseHandler();
    await Promise.all([first, second]);

    expect(handler).toHaveBeenCalledOnce();
  });

  it("rechecks the queue when new work arrives during an active replay", async () => {
    const queue = [{
      data: {
        operationId: "first-operation",
        type: "lesson_complete",
        payload: { lessonId: "lesson-1", studentId: "student-1" },
        status: "pending",
        createdAt: "2026-10-09T10:01:00.000Z",
      },
    }];
    getOfflineRecords.mockImplementation(async () => queue);
    putOfflineRecord.mockImplementation(async (_store, _userId, id, data) => {
      const record = queue.find((item) => item.data.operationId === id);
      if (record) record.data = data;
    });
    let releaseFirst;
    let markStarted;
    const started = new Promise((resolve) => {
      markStarted = resolve;
    });
    const gate = new Promise((resolve) => {
      releaseFirst = resolve;
    });
    const handler = vi.fn(async (_payload, operation) => {
      if (operation.operationId === "first-operation") {
        markStarted();
        await gate;
      }
    });

    const firstSync = syncAcademyOperations("student-1", {
      lesson_complete: handler,
    });
    await started;
    queue.push({
      data: {
        operationId: "second-operation",
        type: "lesson_complete",
        payload: { lessonId: "lesson-2", studentId: "student-1" },
        status: "pending",
        createdAt: "2026-10-09T10:02:00.000Z",
      },
    });
    const secondSync = syncAcademyOperations("student-1", {
      lesson_complete: handler,
    });

    releaseFirst();
    await Promise.all([firstSync, secondSync]);

    expect(handler.mock.calls.map((call) => call[1].operationId)).toEqual([
      "first-operation",
      "second-operation",
    ]);
    expect(queue.map((record) => record.data.status)).toEqual([
      "synced",
      "synced",
    ]);
  });
});
