import { describe, expect, it, vi } from "vitest";

vi.mock("../lib/supabase", () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

import { fetchPublicCourses } from "../lib/publicCourses";

describe("public course catalogue configuration", () => {
  it("reports missing Supabase configuration without exposing values", async () => {
    await expect(fetchPublicCourses()).rejects.toMatchObject({
      code: "SUPABASE_NOT_CONFIGURED",
      message: "The public course catalogue is unavailable.",
    });
  });
});
