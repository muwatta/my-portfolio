const DB_NAME = "muwatta-academy-offline";
const DB_VERSION = 1;
export const OFFLINE_CONTENT_CACHE = "muwatta-academy-content-v4";
export const OFFLINE_MATERIAL_CACHE = "muwatta-academy-materials-v1";
export const SYNCED_QUEUE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
export const SYNCED_QUEUE_MAX_RECORDS = 200;

export const OFFLINE_STORES = {
  courses: "courses",
  lessons: "lessons",
  exercises: "exercises",
  assignments: "assignments",
  materials: "materials",
  progress: "progress",
  drafts: "drafts",
  attempts: "attempts",
  notifications: "notifications",
  leaderboard: "leaderboard",
  syncQueue: "syncQueue",
  examPapers: "examPapers",
  examDrafts: "examDrafts",
  metadata: "metadata",
  profile: "profile",
};

const recordKey = (userId, id) => `${userId}:${id}`;

const requestResult = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const transactionDone = (transaction) =>
  new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });

const openDatabase = () =>
  new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      Object.values(OFFLINE_STORES).forEach((storeName) => {
        if (database.objectStoreNames.contains(storeName)) return;
        const store = database.createObjectStore(storeName, { keyPath: "key" });
        store.createIndex("userId", "userId", { unique: false });
        store.createIndex("updatedAt", "updatedAt", { unique: false });
      });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export async function putOfflineRecord(storeName, userId, id, data) {
  if (!userId) throw new Error("An authenticated student is required.");
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  transaction.objectStore(storeName).put({
    key: recordKey(userId, id),
    id,
    userId,
    data,
    updatedAt: new Date().toISOString(),
  });
  await transactionDone(transaction);
  database.close();
  return data;
}

export async function putOfflineRecordIfAbsent(storeName, userId, id, data) {
  if (!userId) throw new Error("An authenticated student is required.");
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  const store = transaction.objectStore(storeName);
  const key = recordKey(userId, id);
  let inserted = false;
  const request = store.get(key);
  request.onsuccess = () => {
    if (request.result) return;
    store.add({
      key,
      id,
      userId,
      data,
      updatedAt: new Date().toISOString(),
    });
    inserted = true;
  };
  await transactionDone(transaction);
  database.close();
  return inserted;
}

export async function claimOfflineRecord(
  storeName,
  userId,
  id,
  ownerId,
  leaseMs = 60000,
) {
  if (!userId) throw new Error("An authenticated student is required.");
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  const store = transaction.objectStore(storeName);
  const request = store.get(recordKey(userId, id));
  let claimed = null;
  request.onsuccess = () => {
    const record = request.result;
    if (!record) return;
    const operation = record.data;
    const now = Date.now();
    const retryable =
      operation.status === "pending" ||
      (operation.status === "failed" &&
        !operation.permanent &&
        (operation.attempts || 0) < 5 &&
        (!operation.nextRetryAt || Date.parse(operation.nextRetryAt) <= now));
    const expiredLease =
      operation.status === "syncing" &&
      (!operation.syncLeaseUntil || Date.parse(operation.syncLeaseUntil) <= now);
    if (!retryable && !expiredLease) return;
    claimed = {
      ...operation,
      status: "syncing",
      syncOwner: ownerId,
      syncLeaseUntil: new Date(now + leaseMs).toISOString(),
    };
    store.put({
      ...record,
      data: claimed,
      updatedAt: new Date(now).toISOString(),
    });
  };
  await transactionDone(transaction);
  database.close();
  return claimed;
}

export async function getOfflineRecord(storeName, userId, id) {
  if (!userId) return null;
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readonly");
  const record = await requestResult(
    transaction.objectStore(storeName).get(recordKey(userId, id)),
  );
  await transactionDone(transaction);
  database.close();
  return record?.data ?? null;
}

export async function getOfflineRecords(storeName, userId) {
  if (!userId) return [];
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readonly");
  const index = transaction.objectStore(storeName).index("userId");
  const records = await requestResult(index.getAll(userId));
  await transactionDone(transaction);
  database.close();
  return records.sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt),
  );
}

export async function deleteOfflineRecord(storeName, userId, id) {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  transaction.objectStore(storeName).delete(recordKey(userId, id));
  await transactionDone(transaction);
  database.close();
}

export function selectSyncedRecordsToPrune(
  records,
  {
    now = Date.now(),
    retentionMs = SYNCED_QUEUE_RETENTION_MS,
    maxRecords = SYNCED_QUEUE_MAX_RECORDS,
    storagePressure = false,
  } = {},
) {
  const synced = records
    .filter((record) => record.data?.status === "synced")
    .sort((left, right) =>
      String(left.updatedAt).localeCompare(String(right.updatedAt)),
    );
  const excessKeys = new Set(
    synced
      .slice(0, Math.max(0, synced.length - maxRecords))
      .map((record) => record.key),
  );
  const cutoff = now - retentionMs;
  return synced.filter(
    (record) =>
      storagePressure ||
      excessKeys.has(record.key) ||
      !record.data?.syncedAt ||
      Date.parse(record.data.syncedAt) < cutoff,
  );
}

export async function pruneSyncedOfflineRecords(
  storeName,
  userId,
  {
    retentionMs = SYNCED_QUEUE_RETENTION_MS,
    maxRecords = SYNCED_QUEUE_MAX_RECORDS,
  } = {},
) {
  if (!userId) return 0;

  let storagePressure = false;
  if (navigator.storage?.estimate) {
    try {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      storagePressure = quota > 0 && usage / quota >= 0.85;
    } catch {
      storagePressure = false;
    }
  }

  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  const index = transaction.objectStore(storeName).index("userId");
  const records = await requestResult(index.getAll(userId));
  const expired = selectSyncedRecordsToPrune(records, {
    now: Date.now(),
    retentionMs,
    maxRecords,
    storagePressure,
  });
  let removeCount = 0;
  for (const record of expired) {
    transaction.objectStore(storeName).delete(record.key);
    removeCount += 1;
  }
  await transactionDone(transaction);
  database.close();
  return removeCount;
}

export async function clearOfflineUser(userId, { preserveQueue = false } = {}) {
  if (!userId) return;
  const database = await openDatabase();
  const stores = Object.values(OFFLINE_STORES).filter(
    (storeName) => !preserveQueue || storeName !== OFFLINE_STORES.syncQueue,
  );
  const transaction = database.transaction(stores, "readwrite");
  stores.forEach((storeName) => {
    transaction.objectStore(storeName).index("userId").delete(userId);
  });
  await transactionDone(transaction);
  database.close();
}

export async function clearOfflineStoreRecords(storeName, userId) {
  if (!userId) return;
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  const index = transaction.objectStore(storeName).index("userId");
  index.delete(userId);
  await transactionDone(transaction);
  database.close();
}

export async function clearUserStoresResilient(storeNames, clearStore) {
  const clearedStores = [];
  const failedStores = [];
  for (const storeName of storeNames) {
    try {
      await clearStore(storeName);
      clearedStores.push(storeName);
    } catch {
      failedStores.push(storeName);
    }
  }
  return { clearedStores, failedStores };
}

export async function clearDeletedAccountLocalData(userId) {
  if (!userId) return;
  const cleanup = await clearUserStoresResilient(
    Object.values(OFFLINE_STORES),
    (storeName) => clearOfflineStoreRecords(storeName, userId),
  );
  try {
    localStorage.removeItem("academy-session-hint");
  } catch {
    cleanup.failedStores.push("local-session");
  }
  if ("serviceWorker" in navigator) {
    try {
      const registration = await navigator.serviceWorker.ready;
      registration.active?.postMessage({ type: "CLEAR_ACCOUNT_CACHE", userId });
    } catch {
      cleanup.failedStores.push("service-worker-cache");
    }
  }
  return cleanup;
}

export async function clearOfflineDownloads(userId) {
  const stores = [
    OFFLINE_STORES.courses,
    OFFLINE_STORES.lessons,
    OFFLINE_STORES.exercises,
    OFFLINE_STORES.assignments,
    OFFLINE_STORES.materials,
    OFFLINE_STORES.metadata,
  ];
  for (const storeName of stores) {
    const records = await getOfflineRecords(storeName, userId);
    for (const record of records) {
      await deleteOfflineRecord(storeName, userId, record.id);
    }
  }
  if ("caches" in window) {
    const cache = await caches.open(OFFLINE_MATERIAL_CACHE);
    const requests = await cache.keys();
    await Promise.all(requests.map((request) => cache.delete(request)));
  }
}

export async function cacheOfflineAsset(url) {
  if (!("caches" in window)) throw new Error("Offline file storage is unavailable.");
  const response = await fetch(url);
  if (!response.ok) throw new Error("The material could not be downloaded.");
  const cache = await caches.open(OFFLINE_MATERIAL_CACHE);
  await cache.put(url, response.clone());
  return response;
}

export async function removeOfflineAsset(url) {
  if (!("caches" in window)) return;
  const cache = await caches.open(OFFLINE_MATERIAL_CACHE);
  await cache.delete(url);
}

export async function estimateOfflineStorage() {
  if (!navigator.storage?.estimate) return null;
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  return { usage, quota };
}
