import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const edgeFunction = readFileSync(
  "supabase/functions/academy-admin-manage-user/index.ts",
  "utf8",
);
const migration = readFileSync(
  "supabase/migrations/20261474000000_complete_account_deletion.sql",
  "utf8",
);
const profile = readFileSync("src/pages/AcademyProfile.jsx", "utf8");
const offlineStore = readFileSync("src/lib/offlineStore.js", "utf8");
const academyLibrary = readFileSync("src/lib/academy.js", "utf8");

describe("complete account deletion", () => {
  it("derives deletion target from the authenticated JWT", () => {
    expect(edgeFunction).toMatch(/if \(action === "self_delete"\)/);
    expect(edgeFunction).toMatch(/callerClient\.auth\.signInWithPassword/);
    expect(edgeFunction).toMatch(/p_target_user_id: userResult\.user\.id/);
  });

  it("removes storage and database data before deleting authentication", () => {
    expect(edgeFunction).toMatch(/deleteOwnedStorage/);
    expect(edgeFunction).toMatch(/academy_delete_account_data/);
    expect(edgeFunction).toMatch(/service\.auth\.admin\.deleteUser\(userResult\.user\.id\)/);
  });

  it("uses a retryable server-side deletion state", () => {
    expect(migration).toMatch(/academy_account_deletion_jobs/);
    expect(migration).toMatch(/status text not null check/);
    expect(migration).toMatch(/academy_mark_account_deletion_in_progress/);
    expect(migration).toMatch(/academy_mark_account_deletion_result/);
  });

  it("covers personal learning, assessment, communication and role data", () => {
    for (const table of [
      "academy_enrollments",
      "academy_lesson_progress",
      "academy_submissions",
      "academy_exam_attempts",
      "academy_practice_sessions",
      "academy_notifications",
      "academy_direct_messages",
      "academy_leaderboard_points",
      "academy_profiles",
    ]) {
      expect(migration).toContain(`public.${table}`);
    }
  });

  it("does not keep personal identifiers in the deletion job", () => {
    expect(migration).not.toMatch(/\breason\s+text\b/);
    const selfDeleteSection = edgeFunction.slice(
      edgeFunction.indexOf('if (action === "self_delete")'),
      edgeFunction.indexOf('const signupActions'),
    );
    expect(selfDeleteSection).not.toMatch(/metadata:\s*\{/);
  });

  it("passes password confirmation and clears local account data after success", () => {
    expect(academyLibrary).toMatch(/selfDeleteAcademyAccount\(reason, password\)/);
    expect(profile).toMatch(/deletionAcknowledged/);
    expect(profile).toMatch(/clearDeletedAccountLocalData/);
  });

  it("can clear every IndexedDB store and the account session cache", () => {
    expect(offlineStore).toMatch(/export async function clearDeletedAccountLocalData/);
    expect(offlineStore).toMatch(/clearOfflineStoreRecords/);
    expect(offlineStore).toMatch(/clearUserStoresResilient/);
  });
});
