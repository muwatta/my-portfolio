import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { STUDENT_NAVIGATION } from "../components/academy/studentNavigation";

const layout = readFileSync("src/components/academy/AcademyLayout.jsx", "utf8");

describe("student navigation", () => {
  it("provides one unique destination for each student section", () => {
    const destinations = STUDENT_NAVIGATION.map(({ to }) => to);

    expect(new Set(destinations).size).toBe(destinations.length);
    expect(destinations).toEqual([
      "/academy/dashboard",
      "/academy/lessons",
      "/academy/practice",
      "/academy/terminal",
      "/academy/terminal/python",
      "/academy/terminal/cpp",
      "/academy/assignments",
      "/academy/progress",
      "/academy/capstone",
      "/academy/certificates",
      "/academy/messages",
      "/academy/notifications",
      "/academy/profile",
      "/academy/courses",
      "/academy/materials",
      "/academy/exams",
      "/academy/leaderboard",
    ]);
  });

  it("gives the command, Python, and C++ labs separate dashboards", () => {
    const labs = STUDENT_NAVIGATION.filter(({ to }) =>
      to.startsWith("/academy/terminal"),
    ).map(({ label, to }) => [label, to]);

    expect(labs).toEqual([
      ["Command line", "/academy/terminal"],
      ["Python Terminal", "/academy/terminal/python"],
      ["C++ Terminal", "/academy/terminal/cpp"],
    ]);
    expect(STUDENT_NAVIGATION.every(({ panel }) => panel === undefined)).toBe(
      true,
    );
    expect(layout).not.toContain("AcademyTerminalDock");
  });

  it("does not expose projects to students", () => {
    expect(STUDENT_NAVIGATION.some(({ to }) => to === "/academy/projects")).toBe(false);
  });

  it("keeps the five most-used actions in the mobile quick bar", () => {
    expect(
      STUDENT_NAVIGATION.filter(({ quickAccess }) => quickAccess).map(
        ({ label }) => label,
      ),
    ).toEqual(["Home", "Learn", "Practice Lab", "Assignments", "Progress"]);
  });

  it("uses a persistent left sidebar on desktop", () => {
    expect(layout).toContain("lg:sticky lg:top-4");
    expect(layout).toContain("lg:w-64");
    expect(layout).toContain("lg:flex-col");
  });

  it("keeps the complete menu available to mobile users", () => {
    expect(layout).toContain("navigationLinks.map((link) =>");
    expect(layout).toContain('id="academy-navigation"');
    expect(layout).toContain("STUDENT_NAVIGATION.filter(({ quickAccess }) => quickAccess)");
  });
});
