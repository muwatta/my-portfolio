import { beforeEach, describe, expect, it, vi } from "vitest";

const query = vi.hoisted(() => ({
  from: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  select: vi.fn(),
  single: vi.fn(),
}));

vi.mock("../lib/supabase", () => ({
  supabase: { from: query.from },
}));

import { updateAcademyStudentProfile } from "../lib/academy";

describe("updateAcademyStudentProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    query.from.mockReturnValue({ update: query.update });
    query.update.mockReturnValue({ eq: query.eq });
    query.eq.mockReturnValue({ select: query.select });
    query.select.mockReturnValue({ single: query.single });
    query.single.mockResolvedValue({ data: { id: "student-1" }, error: null });
  });

  it("omits school and location columns from the update payload", async () => {
    await updateAcademyStudentProfile("student-1", {
      display_name: "A Student",
      school_id: "school-1",
      state: "State",
      city: "City",
    });

    expect(query.update).toHaveBeenCalledWith({ display_name: "A Student" });
    expect(query.update.mock.calls[0][0]).not.toHaveProperty("school_id");
    expect(query.update.mock.calls[0][0]).not.toHaveProperty("state");
    expect(query.update.mock.calls[0][0]).not.toHaveProperty("city");
  });
});
