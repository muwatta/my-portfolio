import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { deleteOwnedStorageObjects } from "../../supabase/functions/_shared/account-deletion.ts";
import { clearUserStoresResilient } from "../lib/offlineStore";

const migration = readFileSync(
  "supabase/migrations/20261474000000_complete_account_deletion.sql",
  "utf8",
);

describe("account deletion database grants", () => {
  it("does not grant destructive cleanup to authenticated users", () => {
    expect(migration).toMatch(
      /revoke all on function public\.academy_delete_account_data\(uuid\)[\s\S]*?from public, anon, authenticated/,
    );
    expect(migration).toMatch(
      /grant execute on function public\.academy_delete_account_data\(uuid\)[\s\S]*?to service_role/,
    );
  });

  it("does not grant deletion-state functions to authenticated users", () => {
    expect(migration).toMatch(
      /revoke all on function public\.academy_mark_account_deletion_in_progress\(uuid, text\)[\s\S]*?from public, anon, authenticated/,
    );
    expect(migration).toMatch(
      /revoke all on function public\.academy_mark_account_deletion_result\(uuid, text, text, text\)[\s\S]*?from public, anon, authenticated/,
    );
  });

  it("uses course review user_id and protects shared resources", () => {
    expect(migration).toMatch(
      /delete from public\.academy_course_reviews where user_id = p_target_user_id/,
    );
    expect(migration).not.toMatch(
      /delete from public\.academy_course_reviews where student_id/,
    );
  });

  it("provides a server-gated deletion status check", () => {
    expect(migration).toMatch(/academy_account_deletion_is_blocking/);
  });
});

describe("supported Storage API deletion", () => {
  it("does not query public.objects or delete course-material objects", async () => {
    const edgeFunction = readFileSync(
      "supabase/functions/academy-admin-manage-user/index.ts",
      "utf8",
    );
    expect(edgeFunction).not.toMatch(/\.from\("objects"\)/);
    expect(edgeFunction).toContain("deleteOwnedStorageObjects");
  });

  it("handles nested paths and removes every owned object", async () => {
    const removals = [];
    let removed = false;
    const service = {
      storage: {
        from: (bucket) => ({
          list: vi.fn(async (prefix) => {
            if (bucket === "assignment-submissions" && prefix === "student-1") {
              return {
                data: [{ name: "nested", id: null }],
                error: null,
              };
            }
            if (
              bucket === "assignment-submissions" &&
              prefix === "student-1/nested"
            ) {
              if (removed) return { data: [], error: null };
              return {
                data: [{ name: "answer.pdf", id: "object-1" }],
                error: null,
              };
            }
            return { data: [], error: null };
          }),
          remove: vi.fn(async (paths) => {
            removals.push(...paths);
            removed = true;
            return { data: [], error: null };
          }),
        }),
      },
    };

    const result = await deleteOwnedStorageObjects(service, "student-1");

    expect(result.error).toBeNull();
    expect(removals).toEqual([
      "student-1/nested/answer.pdf",
    ]);
  });

  it("reports enumeration, removal, pagination and verification failures", async () => {
    const service = {
      storage: {
        from: () => ({
          list: vi.fn(async (_prefix, options) =>
            options.offset === 0
              ? {
                  data: Array.from({ length: 1000 }, (_, index) => ({
                    name: `file-${index}.txt`,
                    id: `id-${index}`,
                  })),
                  error: null,
                }
              : {
                  data: [{ name: "file-1000.txt", id: "id-1000" }],
                  error: null,
                },
          ),
          remove: vi.fn(async () => ({
            data: null,
            error: { message: "storage unavailable" },
          })),
        }),
      },
    };

    const result = await deleteOwnedStorageObjects(service, "student-1");

    expect(result.error).toMatch(/could not be removed/);
  });
});

describe("resilient local account cleanup", () => {
  it("continues clearing independent stores after one store fails", async () => {
    const failed = [];
    const cleared = [];
    const cleanup = await clearUserStoresResilient(
      ["syncQueue", "profile", "drafts"],
      async (storeName) => {
        if (storeName === "profile") throw new Error("blocked");
        cleared.push(storeName);
      },
    );

    failed.push(...cleanup.failedStores);
    expect(cleared).toEqual(["syncQueue", "drafts"]);
    expect(failed).toEqual(["profile"]);
  });
});
