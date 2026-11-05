import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AcademyLessons from "../pages/AcademyLessons";
import { readFileSync } from "node:fs";

const contentHealthMigration = readFileSync(
  "supabase/migrations/20261466000000_python_lesson_content_health.sql",
  "utf8",
);

const mocks = vi.hoisted(() => ({
  getLessons: vi.fn(),
}));

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => ({ user: { id: "python-student" } }),
}));

vi.mock("../lib/academy", () => ({
  getAcademyLessons: mocks.getLessons,
}));

vi.mock("../lib/academyOffline", () => ({
  fetchWithOfflineFallback: ({ fetcher }) =>
    fetcher().then((result) => ({ ...result, offline: false })),
}));

vi.mock("../components/academy/DownloadedCourseManager", () => ({
  default: () => null,
}));

function pythonLesson({
  id,
  title,
  weekNumber = 1,
  weekTitle = "Python foundations",
  status = "available",
  objectives = [],
  courseSlug = "python-for-ai-machine-learning",
  courseTitle = "Python for AI and Machine Learning",
}) {
  return {
    id,
    title,
    lesson_number: Number(id.replace(/\D/g, "")) || 1,
    status,
    objectives,
    academy_weeks: {
      week_number: weekNumber,
      title: weekTitle,
      academy_courses: {
        slug: courseSlug,
        title: courseTitle,
        duration_weeks: courseSlug === "python-for-ai-machine-learning" ? 12 : 16,
      },
    },
  };
}

function renderPage() {
  return render(
    <MemoryRouter>
      <AcademyLessons />
    </MemoryRouter>,
  );
}

describe("Python course lesson experience", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getLessons.mockResolvedValue({
      data: [
        pythonLesson({
          id: "lesson-1",
          title: "Python variables",
          status: "completed",
          objectives: ["Store and update values"],
        }),
        pythonLesson({
          id: "lesson-2",
          title: "Decisions with conditionals",
          status: "in-progress",
          objectives: ["Use if and else branches"],
        }),
        pythonLesson({
          id: "lesson-3",
          title: "Repeating with loops",
          weekNumber: 2,
          weekTitle: "Loops and collections",
          status: "available",
          objectives: ["Repeat work with for and while loops"],
        }),
        pythonLesson({
          id: "lesson-4",
          title: "Working with lists",
          weekNumber: 2,
          weekTitle: "Loops and collections",
          status: "locked",
          objectives: ["Store related items in a list"],
        }),
      ],
      error: null,
      configured: true,
    });
  });

  it("shows a Python-specific overview and lesson search", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "Build your Python skills, step by step",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("12 weeks")).toBeInTheDocument();
    expect(screen.getByText("4 practical lessons")).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: /find a lesson or concept/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Showing 4 of 4 lessons")).toBeInTheDocument();
  });

  it("filters Python lessons by title and learning objective", async () => {
    renderPage();
    const search = await screen.findByRole("searchbox", {
      name: /find a lesson or concept/i,
    });

    fireEvent.change(search, { target: { value: "branches" } });

    expect(await screen.findByText("Decisions with conditionals")).toBeInTheDocument();
    expect(screen.queryByText("Repeating with loops")).not.toBeInTheDocument();
    expect(screen.getByText("Showing 1 of 4 lessons")).toBeInTheDocument();
  });

  it("filters Python lessons by learning status and clears empty results", async () => {
    renderPage();
    const status = await screen.findByRole("combobox", {
      name: /lesson status/i,
    });

    fireEvent.change(status, { target: { value: "locked" } });

    expect(await screen.findByText("Working with lists")).toBeInTheDocument();
    expect(screen.getByText("Showing 1 of 4 lessons")).toBeInTheDocument();

    fireEvent.change(
      screen.getByRole("searchbox", { name: /find a lesson or concept/i }),
      { target: { value: "not in this course" } },
    );
    expect(
      await screen.findByText("No lessons match those filters"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /clear filters/i }));

    await waitFor(() =>
      expect(screen.getByText("Showing 4 of 4 lessons")).toBeInTheDocument(),
    );
  });

  it("keeps Python-specific filters off other course paths", async () => {
    mocks.getLessons.mockResolvedValue({
      data: [
        pythonLesson({
          id: "cpp-lesson-1",
          title: "Microcontroller outputs",
          courseSlug: "cpp-embedded-robotics",
          courseTitle: "C++ for Embedded Robotics",
        }),
      ],
      error: null,
      configured: true,
    });
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Learn, one win at a time" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("searchbox", { name: /find a lesson or concept/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Microcontroller outputs")).toBeInTheDocument();
  });

  it("shows a progressive status bar for the Python lesson journey", async () => {
    renderPage();

    expect(
      await screen.findByLabelText("Lesson journey status"),
    ).toBeInTheDocument();
    expect(screen.getByText("1 completed")).toBeInTheDocument();
    expect(screen.getByText("1 in progress")).toBeInTheDocument();
    expect(screen.getByText("1 available")).toBeInTheDocument();
    expect(screen.getByText("1 locked")).toBeInTheDocument();
  });

  it("shows a progressive status bar for the Python lesson journey", async () => {
    renderPage();

    expect(
      await screen.findByLabelText("Lesson journey status"),
    ).toBeInTheDocument();
    expect(screen.getByText("1 completed")).toBeInTheDocument();
    expect(screen.getByText("1 in progress")).toBeInTheDocument();
    expect(screen.getByText("1 available")).toBeInTheDocument();
    expect(screen.getByText("1 locked")).toBeInTheDocument();
  });

  it("keeps all twelve Python weeks published and repairs empty lesson content", () => {
    expect(contentHealthMigration).toContain("duration_weeks = 12");
    expect(contentHealthMigration).toContain("week.week_number between 1 and 12");
    expect(contentHealthMigration).toContain("lesson.content = '{}'::jsonb");
    expect(contentHealthMigration).toContain(
      "content = jsonb_build_object",
    );
  });
});
