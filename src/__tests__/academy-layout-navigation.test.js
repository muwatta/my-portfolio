import { describe, expect, it } from "vitest";
import { getWorkspaceNavigation } from "../components/academy/workspaceNavigation";

describe("Academy workspace navigation", () => {
  it("keeps each supported workspace on its existing role-specific routes", () => {
    expect(getWorkspaceNavigation("student").map(({ to }) => to)).toContain(
      "/academy/lessons",
    );
    expect(getWorkspaceNavigation("teacher").map(({ to }) => to)).toContain(
      "/academy/teacher/assignments",
    );
    expect(getWorkspaceNavigation("grader").map(({ to }) => to)).toContain(
      "/academy/grading",
    );
    expect(getWorkspaceNavigation("admin").map(({ to }) => to)).toContain(
      "/academy/admin/students",
    );
    expect(
      getWorkspaceNavigation("school-admin").map(({ to }) => to),
    ).toContain("/academy/school-admin/messages");
  });

  it("does not fall back to student or staff links for an unsupported workspace", () => {
    expect(getWorkspaceNavigation("unknown")).toEqual([]);
    expect(getWorkspaceNavigation("__proto__")).toEqual([]);
  });

  it("uses the active course language for the student terminal link", () => {
    expect(
      getWorkspaceNavigation("student", "cpp").find(({ label }) =>
        label.includes("Terminal"),
      ),
    ).toMatchObject({
      label: "C++ Terminal",
      to: "/academy/terminal/cpp",
    });
  });
});
