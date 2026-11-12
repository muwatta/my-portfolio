import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  getStudentNavigation,
  STUDENT_NAVIGATION,
} from "../components/academy/studentNavigation";

const layout = readFileSync("src/components/academy/AcademyLayout.jsx", "utf8");

describe("student navigation", () => {
  it("provides one unique destination for each student section", () => {
    const destinations = STUDENT_NAVIGATION.map(({ to }) => to);

    expect(new Set(destinations).size).toBe(destinations.length);
    expect(destinations).toEqual([
      "/academy/dashboard",
      "/academy/lessons",
      "/academy/practice",
      "/academy/terminal/python",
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

  it("keeps only the Python terminal practice in the nav", () => {
    const labs = STUDENT_NAVIGATION.filter(({ to }) =>
      to.startsWith("/academy/terminal"),
    ).map(({ label, to }) => [label, to]);

    expect(labs).toEqual([
      ["Python Terminal", "/academy/terminal/python"],
    ]);
    expect(STUDENT_NAVIGATION.every(({ panel }) => panel === undefined)).toBe(
      true,
    );
    expect(layout).not.toContain("AcademyTerminalDock");
  });

  it("shows a terminal that matches the learner's active course", () => {
    const pythonTerminal = getStudentNavigation("python").find(({ to }) =>
      to.startsWith("/academy/terminal"),
    );
    const cppTerminal = getStudentNavigation("cpp").find(({ to }) =>
      to.startsWith("/academy/terminal"),
    );
    const displayNameCppTerminal = getStudentNavigation("C++").find(({ to }) =>
      to.startsWith("/academy/terminal"),
    );
    const unknownCourseTerminal = getStudentNavigation("shell").find(
      ({ to }) => to.startsWith("/academy/terminal"),
    );

    expect(pythonTerminal).toMatchObject({
      label: "Python Terminal",
      to: "/academy/terminal/python",
    });
    expect(cppTerminal).toMatchObject({
      label: "C++ Terminal",
      to: "/academy/terminal/cpp",
    });
    expect(displayNameCppTerminal).toMatchObject({
      label: "C++ Terminal",
      to: "/academy/terminal/cpp",
    });
    expect(unknownCourseTerminal).toBeUndefined();
    expect(layout).toContain("getActiveCourseForStudent(user.id)");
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
    expect(layout).toContain("navigationLinks.filter(({ quickAccess }) => quickAccess)");
  });
});
