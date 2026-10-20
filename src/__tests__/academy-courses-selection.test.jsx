import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import AcademyCourses from "../pages/AcademyCourses";
import {
  getAcademyCourses,
  getActiveCourseForStudent,
  selectAcademyCourse,
} from "../lib/academy";

vi.mock("../lib/academy", () => ({
  getAcademyCourses: vi.fn(),
  getActiveCourseForStudent: vi.fn(),
  selectAcademyCourse: vi.fn(),
}));

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => ({ user: { id: "student-1" } }),
}));

vi.mock("../lib/academyOffline", () => ({
  fetchWithOfflineFallback: async ({ fetcher }) => ({
    ...(await fetcher()),
    offline: false,
  }),
}));

vi.mock("../lib/offlineStore", () => ({
  OFFLINE_STORES: { courses: "courses" },
}));

vi.mock("../components/academy/CourseReviews", () => ({
  default: () => null,
}));

vi.mock("../components/academy/DownloadedCourseManager", () => ({
  default: () => null,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("course selection guidance", () => {
  it("identifies the current course and explains why the other course is unavailable", async () => {
    getAcademyCourses.mockResolvedValue({
      data: [
        {
          id: "python-course",
          title: "Python for AI and ML",
          duration_weeks: 11,
          language: "Python",
          academy_subjects: { name: "Artificial Intelligence" },
        },
        {
          id: "cpp-course",
          title: "C++ for Embedded Systems",
          duration_weeks: 24,
          language: "C++",
          academy_subjects: { name: "Embedded Systems" },
        },
      ],
      configured: true,
    });
    getActiveCourseForStudent.mockResolvedValue({
      data: {
        id: "python-course",
        title: "Python for AI and ML",
      },
    });

    render(
      <MemoryRouter>
        <AcademyCourses />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("region", { name: "Your current course" }),
    ).toHaveTextContent("Python for AI and ML");
    expect(
      screen.getByRole("link", { name: "Continue learning" }),
    ).toHaveAttribute("href", "/academy/lessons");

    expect(
      screen.getByText(/This course is locked while you are on/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Locked while you’re on Python for AI and ML",
      }),
    ).toBeDisabled();
    expect(
      screen.getByText(
        (_, element) =>
          element?.tagName === "P" &&
          element.textContent.includes(
            "This course is locked while you are on",
          ) &&
          element.textContent.includes(
            "Ask your teacher or an Academy admin if you need to switch courses",
          ),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Your current course: Python for AI and ML",
      }),
    ).toBeDisabled();
    expect(selectAcademyCourse).not.toHaveBeenCalled();
  });

  it("filters the course library by subject without allowing a second course", async () => {
    getAcademyCourses.mockResolvedValue({
      data: [
        {
          id: "python-course",
          title: "Python for AI and ML",
          duration_weeks: 11,
          language: "Python",
          academy_subjects: { name: "Artificial Intelligence" },
        },
        {
          id: "cpp-course",
          title: "C++ for Embedded Systems",
          duration_weeks: 24,
          language: "C++",
          academy_subjects: { name: "Embedded Systems" },
        },
      ],
      configured: true,
    });
    getActiveCourseForStudent.mockResolvedValue({ data: null });

    render(
      <MemoryRouter>
        <AcademyCourses />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: "Choose your learning path" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Select course: Python for AI and ML" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Select course: C++ for Embedded Systems",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/You can follow one course at a time/),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Embedded Systems" }),
    );

    expect(
      screen.getByRole("button", {
        name: "Select course: C++ for Embedded Systems",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Select course: Python for AI and ML",
      }),
    ).not.toBeInTheDocument();
  });

  it("disables both selection controls immediately after a course is selected", async () => {
    getAcademyCourses.mockResolvedValue({
      data: [
        {
          id: "python-course",
          title: "Python for AI and ML",
          duration_weeks: 11,
        },
        {
          id: "cpp-course",
          title: "C++ for Embedded Systems",
          duration_weeks: 24,
        },
      ],
      configured: true,
    });
    getActiveCourseForStudent.mockResolvedValue({ data: null });
    selectAcademyCourse.mockResolvedValue({ error: null });

    render(
      <MemoryRouter>
        <AcademyCourses />
      </MemoryRouter>,
    );

    const pythonButton = await screen.findByRole("button", {
      name: "Select course: Python for AI and ML",
    });
    fireEvent.click(pythonButton);

    expect(await screen.findByRole("region", { name: "Your current course" }))
      .toHaveTextContent("Python for AI and ML");
    expect(
      screen.getByRole("button", {
        name: "Your current course: Python for AI and ML",
      }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", {
        name: "Locked while you’re on Python for AI and ML",
      }),
    ).toBeDisabled();
    expect(selectAcademyCourse).toHaveBeenCalledTimes(1);
  });
});
