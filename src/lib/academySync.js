import {
  OFFLINE_STORES,
  claimOfflineRecord,
  getOfflineRecords,
  putOfflineRecord,
  putOfflineRecordIfAbsent,
} from "./offlineStore";

const listeners = new Set();
const syncPromises = new Map();
const retryTimers = new Map();
let started = false;
let lastQueuedAt = 0;
const MAX_SYNC_ATTEMPTS = 5;

const emit = (state, userId = null) =>
  listeners.forEach(({ listener, userId: subscribedUserId }) => {
    if (subscribedUserId && userId && subscribedUserId !== userId) return;
    listener(state);
  });
const online = () =>
  typeof navigator === "undefined" || navigator.onLine !== false;
const createOperationId = () =>
  globalThis.crypto?.randomUUID?.() ||
  `academy-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const nextQueuedAt = () => {
  lastQueuedAt = Math.max(Date.now(), lastQueuedAt + 1);
  return new Date(lastQueuedAt).toISOString();
};

export function classifyAcademySyncFailure(error) {
  const status = Number(error?.statusCode ?? error?.status ?? 0);
  const code = String(error?.code ?? "").toUpperCase();
  const message = String(error?.message ?? error ?? "").toLowerCase();

  if (
    error?.permanent === true ||
    status === 403 ||
    /permission denied|not owner|ownership|forbidden|unauthorized|access denied/.test(message)
  ) {
    return {
      permanent: true,
      category: "authorization",
      resolution: "This operation is not authorized for the signed-in account.",
    };
  }
  if (
    status === 404 ||
    /not found|does not exist|deleted|archived/.test(message)
  ) {
    return {
      permanent: true,
      category: "missing",
      resolution: "The original assignment or resource is no longer available.",
    };
  }
  if (
    status === 400 ||
    status === 422 ||
    code === "PGRST116" ||
    /invalid payload|invalid input|required field|malformed|missing required/.test(message)
  ) {
    return {
      permanent: true,
      category: "invalid",
      resolution: "This saved submission needs to be corrected or re-created.",
    };
  }
  if (
    status === 408 ||
    status === 429 ||
    status >= 500 ||
    !status ||
    /network|timeout|timed out|failed to fetch|connection|temporarily unavailable|service unavailable/.test(message)
  ) {
    return {
      permanent: false,
      category: "transient",
      resolution: "Retry when the connection and server are available.",
    };
  }

  return {
    permanent: false,
    category: "transient",
    resolution: "Retry after checking the connection.",
  };
}

function scheduleRetry(userId, delay, handlers, options) {
  const existingTimer = retryTimers.get(userId);
  if (existingTimer) clearTimeout(existingTimer);
  if (delay === null || !online()) {
    retryTimers.delete(userId);
    return;
  }
  const jitter = 0.85 + Math.random() * 0.3;
  const scheduledDelay = Math.max(250, Math.round(delay * jitter));

  const timer = setTimeout(() => {
    retryTimers.delete(userId);
    void syncAcademyOperations(userId, handlers, options).catch((error) => {
      emit(
        {
          online: online(),
          status: "failed",
          pending: 1,
          lastError:
            error?.message || "Academy progress could not be synchronized.",
        },
        userId,
      );
    });
  }, scheduledDelay);
  retryTimers.set(userId, timer);
}

export function stopAcademyRetryTimers(userId = null) {
  if (userId) {
    clearTimeout(retryTimers.get(userId));
    retryTimers.delete(userId);
    return;
  }
  retryTimers.forEach((timer) => clearTimeout(timer));
  retryTimers.clear();
}

export function subscribeToAcademySync(listener, userId = null) {
  const subscription = { listener, userId };
  listeners.add(subscription);
  listener({ online: online(), status: "idle", pending: 0 });
  return () => listeners.delete(subscription);
}

export function startAcademySync(onRetry = null) {
  if (typeof window === "undefined") return () => undefined;
  if (started) return () => undefined;
  started = true;
  const handleOnline = () => {
    emit({ online: true, status: "reconnected" });
    onRetry?.();
  };
  const handleOffline = () => {
    stopAcademyRetryTimers();
    emit({ online: false, status: "offline" });
  };
  const handleVisibility = () => {
    if (document.visibilityState === "visible" && online()) onRetry?.();
  };
  window.addEventListener("online", handleOnline);
  window.addEventListener("offline", handleOffline);
  document.addEventListener("visibilitychange", handleVisibility);
  return () => {
    window.removeEventListener("online", handleOnline);
    window.removeEventListener("offline", handleOffline);
    document.removeEventListener("visibilitychange", handleVisibility);
    started = false;
    stopAcademyRetryTimers();
  };
}

export async function enqueueAcademyOperation(userId, operation) {
  if (!userId) throw new Error("An authenticated student is required.");
  const operationId = operation.operationId || createOperationId();
  const sequenceKey =
    operation.sequenceKey ||
    operation.payload?.assignmentSequenceKey ||
    (operation.type === "assignment_submission"
      ? `course:${operation.payload?.courseId || "unknown"}`
      : operation.type);
  const record = {
    operationId,
    userId,
    type: operation.type,
    sequenceKey,
    payload: operation.payload,
    createdAt: operation.createdAt || nextQueuedAt(),
    status: "pending",
    attempts: 0,
    lastError: null,
  };
  const inserted = await putOfflineRecordIfAbsent(
    OFFLINE_STORES.syncQueue,
    userId,
    operationId,
    record,
  );
  if (inserted && typeof navigator !== "undefined" && "serviceWorker" in navigator) {
    void navigator.serviceWorker.ready
      .then((registration) => registration.sync?.register("academy-sync"))
      .catch(() => undefined);
  }
  if (inserted) emit({ online: online(), status: "pending", pending: 1 }, userId);
  return operationId;
}

export async function retryFailedAcademyOperations(userId) {
  if (!userId) throw new Error("An authenticated student is required.");
  const records = await getOfflineRecords(OFFLINE_STORES.syncQueue, userId);
  let resetCount = 0;
  let resolutionCount = 0;
  for (const record of records) {
    const operation = record.data;
    if (operation.status !== "failed") continue;
    if (
      operation.permanent ||
      operation.failureCategory === "authorization" ||
      operation.failureCategory === "missing" ||
      operation.failureCategory === "invalid"
    ) {
      resolutionCount += 1;
      continue;
    }
    if ((operation.attempts || 0) >= 5) {
      resolutionCount += 1;
      continue;
    }
    await putOfflineRecord(
      OFFLINE_STORES.syncQueue,
      userId,
      operation.operationId,
      {
        ...operation,
        status: "pending",
        attempts: 0,
        permanent: false,
        lastError: null,
        nextRetryAt: null,
        syncOwner: null,
        syncLeaseUntil: null,
      },
    );
    resetCount += 1;
  }
  emit(
    {
      online: online(),
      status: resetCount ? "pending" : resolutionCount ? "failed" : "synced",
      pending: resetCount,
      failed: resolutionCount,
    },
    userId,
  );
  return resetCount;
}

export async function getPendingAcademyOperations(userId) {
  const records = await getOfflineRecords(OFFLINE_STORES.syncQueue, userId);
  const now = Date.now();
  return records
    .map((record) => record.data)
    .filter(
      (operation) =>
        (operation.status === "pending" ||
          (operation.status === "syncing" &&
            (!operation.syncLeaseUntil ||
              Date.parse(operation.syncLeaseUntil) <= now)) ||
          (operation.status === "failed" &&
            !operation.permanent &&
            (operation.attempts || 0) < 5)) &&
        (!operation.nextRetryAt ||
          Date.parse(operation.nextRetryAt) <= now),
    )
    .sort(
      (left, right) =>
        Date.parse(left.createdAt) - Date.parse(right.createdAt) ||
        String(left.operationId).localeCompare(String(right.operationId)),
    );
}

export async function syncAcademyOperations(
  userId,
  handlers = {},
  { isSessionCurrent } = {},
) {
  if (!userId || !online()) return;
  const inFlight = syncPromises.get(userId);
  if (inFlight) return inFlight;

  const syncPromise = (async () => {
    const operations = await getPendingAcademyOperations(userId);
    const queuedRecords = await getOfflineRecords(
      OFFLINE_STORES.syncQueue,
      userId,
    );
    const assignmentSequenceHeads = new Map();
    queuedRecords
      .map((record) => record.data)
      .filter(
        (operation) =>
          operation.type === "assignment_submission" &&
          operation.status !== "synced",
      )
      .sort(
        (left, right) =>
          Date.parse(left.createdAt) - Date.parse(right.createdAt) ||
          String(left.operationId).localeCompare(String(right.operationId)),
      )
      .forEach((operation) => {
        const sequenceKey =
          operation.sequenceKey ||
          operation.payload?.assignmentSequenceKey ||
          "assignment";
        const sequence =
          assignmentSequenceHeads.get(sequenceKey) || [];
        sequence.push(operation.operationId);
        assignmentSequenceHeads.set(sequenceKey, sequence);
      });
    const reportQueueState = async () => {
      const records = await getOfflineRecords(OFFLINE_STORES.syncQueue, userId);
      const remaining = records.map((record) => record.data);
      const now = Date.now();
      const failed = remaining.filter(
        (operation) =>
          operation.status === "failed" &&
          (operation.permanent || (operation.attempts || 0) >= 5),
      );
      const recoverableFailed = remaining.filter(
        (operation) =>
          operation.status === "failed" &&
          !operation.permanent &&
          operation.failureCategory !== "retry-limit" &&
          (operation.attempts || 0) < MAX_SYNC_ATTEMPTS,
      );
      const lastError = failed
        .map((operation) => operation.lastError)
        .filter(Boolean)
        .pop();
      const resolution = remaining
        .filter((operation) => operation.status === "failed")
        .map((operation) => operation.resolution)
        .filter(Boolean)
        .pop();
      const pending = remaining.filter(
        (operation) =>
          operation.status === "pending" ||
          operation.status === "syncing" ||
          (operation.status === "failed" &&
            !operation.permanent &&
            (operation.attempts || 0) < 5),
      );
      const retryAt = remaining
        .flatMap((operation) => {
          if (
            operation.status === "pending" &&
            !operation.permanent &&
            (operation.attempts || 0) < 5 &&
            operation.nextRetryAt
          ) {
            return [Date.parse(operation.nextRetryAt)];
          }
          if (
            operation.status === "syncing" &&
            operation.syncLeaseUntil
          ) {
            return [Date.parse(operation.syncLeaseUntil)];
          }
          return [];
        })
        .filter((timestamp) => Number.isFinite(timestamp) && timestamp > now)
        .sort((left, right) => left - right)[0];
      scheduleRetry(
        userId,
        retryAt === undefined ? null : retryAt - now,
        handlers,
        { isSessionCurrent },
      );
      emit({
        online: online(),
        status: !online()
          ? "offline"
          : failed.length
            ? "failed"
            : pending.length
              ? "pending"
              : "synced",
        pending: pending.length,
        failed: failed.length,
        recoverableFailed: recoverableFailed.length,
        lastError: resolution || lastError,
      }, userId);
    };
    if (!operations.length) {
      await reportQueueState();
      return;
    }
    emit({ online: true, status: "syncing", pending: operations.length }, userId);
    for (const operation of operations) {
      if (!online()) break;
      if (
        operation.type === "assignment_submission" &&
        assignmentSequenceHeads
            .get(operation.sequenceKey || "assignment")?.[0] !==
            operation.operationId
      ) {
        continue;
      }
      const ownerId = createOperationId();
      const claimed = await claimOfflineRecord(
        OFFLINE_STORES.syncQueue,
        userId,
        operation.operationId,
        ownerId,
      );
      if (!claimed) continue;
      if (!online()) {
        await putOfflineRecord(
          OFFLINE_STORES.syncQueue,
          userId,
          operation.operationId,
          {
            ...claimed,
            status: "pending",
            syncOwner: null,
            syncLeaseUntil: null,
          },
        );
        break;
      }
      const handler = handlers[operation.type];
      if (!handler) {
        await putOfflineRecord(OFFLINE_STORES.syncQueue, userId, operation.operationId, {
          ...claimed,
          status: "failed",
          permanent: true,
          failureCategory: "invalid",
          resolution: "This operation has no compatible sync handler.",
          lastError: "No sync handler is available for this operation.",
          syncOwner: null,
          syncLeaseUntil: null,
        });
        continue;
      }
      try {
        if (isSessionCurrent) {
          let sessionIsCurrent;
          try {
            sessionIsCurrent = await isSessionCurrent(userId);
          } catch (error) {
            await putOfflineRecord(
              OFFLINE_STORES.syncQueue,
              userId,
              operation.operationId,
              {
                ...claimed,
                status: "pending",
                syncOwner: null,
                syncLeaseUntil: null,
              },
            );
            emit({
              online: online(),
              status: "pending",
              pending: operations.length,
              lastError: error?.message || "The Academy session could not be verified.",
            }, userId);
            break;
          }
          if (!sessionIsCurrent) {
            await putOfflineRecord(
              OFFLINE_STORES.syncQueue,
              userId,
              operation.operationId,
              {
                ...claimed,
                status: "pending",
                syncOwner: null,
                syncLeaseUntil: null,
              },
            );
            break;
          }
        }
        await handler(claimed.payload, claimed);
        await putOfflineRecord(OFFLINE_STORES.syncQueue, userId, operation.operationId, {
          ...claimed,
          status: "synced",
          syncedAt: new Date().toISOString(),
          payload: claimed.payload?.file
            ? { ...claimed.payload, file: null }
            : claimed.payload,
          syncOwner: null,
          syncLeaseUntil: null,
        });
        if (
          operation.type === "assignment_submission" &&
          assignmentSequenceHeads
            .get(operation.sequenceKey || "assignment")?.[0] ===
            operation.operationId
        ) {
          const sequenceKey = operation.sequenceKey || "assignment";
          const sequence = assignmentSequenceHeads.get(sequenceKey) || [];
          sequence.shift();
          if (sequence.length) {
            assignmentSequenceHeads.set(sequenceKey, sequence);
          } else {
            assignmentSequenceHeads.delete(sequenceKey);
          }
        }
      } catch (error) {
        const attempts = (claimed.attempts || 0) + 1;
        const classification = classifyAcademySyncFailure(error);
        const retryLimitReached = attempts >= MAX_SYNC_ATTEMPTS;
        const permanent =
          classification.permanent || retryLimitReached;
        const failureCategory = retryLimitReached
          ? "retry-limit"
          : classification.category;
        const resolution = retryLimitReached
          ? "Automatic retries stopped after repeated failures. Review the saved operation before retrying."
          : classification.resolution;
        await putOfflineRecord(OFFLINE_STORES.syncQueue, userId, operation.operationId, {
          ...claimed,
          attempts,
          status: permanent ? "failed" : "pending",
          permanent,
          failureCategory,
          resolution,
          lastError: error?.message || "Sync failed.",
          nextRetryAt: permanent
            ? null
            : new Date(Date.now() + Math.min(300000, 1000 * 2 ** attempts)).toISOString(),
          syncOwner: null,
          syncLeaseUntil: null,
        });
      }
    }
    await reportQueueState();
  })();
  syncPromises.set(userId, syncPromise);
  try {
    return await syncPromise;
  } finally {
    if (syncPromises.get(userId) === syncPromise) {
      syncPromises.delete(userId);
    }
  }
}
