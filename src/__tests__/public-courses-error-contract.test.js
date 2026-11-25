import { beforeEach, describe, expect, it, vi } from "vitest";

const supabaseState = vi.hoisted(() => ({
  configured: true,
  result: { data: [], error: null },
}));

vi.mock("../lib/supabase", () => ({
  isSupabaseConfigured: supabaseState.configured,
  supabase: supabaseState.configured
    ? {
        from: vi.fn(() => ({
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              order: vi.fn(async () => supabaseState.result),
            })),
          })),
        })),
      }
    : null,
}));

import { fetchPublicCourses } from "../lib/publicCourses";

describe("public course catalogue error contract", () => {
  beforeEach(() => {
    supabaseState.configured = true;
    supabaseState.result = { data: [], error: null };
  });

  it("returns a successfully populated catalogue", async () => {
    supabaseState.result = {
      data: [
        {
          id: "course-1",
          slug: "python",
          title: "Python",
          short_description: "Learn Python",
          description: "",
          duration_weeks: 12,
          language: "Python",
          sort_order: 1,
        },
      ],
      error: null,
    };
    await expect(fetchPublicCourses()).resolves.toEqual([
      expect.objectContaining({ slug: "python", title: "Python" }),
    ]);
  });

  it("returns an empty array for a successfully empty catalogue", async () => {
    await expect(fetchPublicCourses()).resolves.toEqual([]);
  });

  it("throws a safe error for a failed database request", async () => {
    supabaseState.result = {
      data: null,
      error: { message: "internal relation detail" },
    };
    await expect(fetchPublicCourses()).rejects.toThrow(
      "The published course catalogue is temporarily unavailable.",
    );
  });
});
