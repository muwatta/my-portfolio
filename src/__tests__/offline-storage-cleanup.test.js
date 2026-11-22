import { describe, expect, it } from "vitest";
import {
  selectSyncedRecordsToPrune,
  SYNCED_QUEUE_RETENTION_MS,
} from "../lib/offlineStore";

describe("offline storage cleanup", () => {
  const now = Date.parse("2026-11-22T12:00:00.000Z");

  it("prunes only old synced records and preserves active queue states", () => {
    const records = [
      {
        key: "student:pending",
        updatedAt: "2026-11-01T12:00:00.000Z",
        data: { status: "pending", payload: { sourceCode: "keep me" } },
      },
      {
        key: "student:syncing",
        updatedAt: "2026-11-01T12:00:00.000Z",
        data: { status: "syncing", payload: { sourceCode: "keep me too" } },
      },
      {
        key: "student:failed",
        updatedAt: "2026-11-01T12:00:00.000Z",
        data: { status: "failed", permanent: true, payload: { assignmentId: "a1" } },
      },
      {
        key: "student:synced-old",
        updatedAt: "2026-09-01T12:00:00.000Z",
        data: { status: "synced", syncedAt: "2026-09-01T12:00:00.000Z" },
      },
      {
        key: "student:synced-new",
        updatedAt: "2026-11-20T12:00:00.000Z",
        data: { status: "synced", syncedAt: "2026-11-20T12:00:00.000Z" },
      },
    ];

    const selected = selectSyncedRecordsToPrune(records, {
      now,
      retentionMs: SYNCED_QUEUE_RETENTION_MS,
      maxRecords: 200,
    });

    expect(selected.map((record) => record.key)).toEqual([
      "student:synced-old",
    ]);
  });

  it("uses the record limit and storage-pressure safeguard", () => {
    const records = Array.from({ length: 4 }, (_, index) => ({
      key: `synced-${index}`,
      updatedAt: `2026-11-0${index + 1}T12:00:00.000Z`,
      data: {
        status: "synced",
        syncedAt: `2026-11-0${index + 1}T12:00:00.000Z`,
      },
    }));

    expect(
      selectSyncedRecordsToPrune(records, {
        now,
        retentionMs: SYNCED_QUEUE_RETENTION_MS,
        maxRecords: 2,
      }).map((record) => record.key),
    ).toEqual(["synced-0", "synced-1"]);
    expect(
      selectSyncedRecordsToPrune(records, {
        now,
        retentionMs: SYNCED_QUEUE_RETENTION_MS,
        maxRecords: 200,
        storagePressure: true,
      }).map((record) => record.key),
    ).toHaveLength(4);
  });
});
