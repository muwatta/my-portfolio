// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

const authState = vi.hoisted(() => ({
  current: {
    initializing: false,
    user: null,
    isAdmin: false,
    isSchoolAdmin: false,
    isTeacher: false,
  },
}));

const { fetchPublicCourses } = vi.hoisted(() => ({
  fetchPublicCourses: vi.fn(),
}));

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => authState.current,
}));

vi.mock("../context/useTheme", () => ({
  useTheme: () => ({ theme: "light", toggle: vi.fn() }),
}));

vi.mock("../lib/publicCourses", () => ({
  fetchPublicCourses,
  coursePath: (slug) => `/courses/${slug}`,
  courseSummary: (course) => course.shortDescription || course.description,
}));

import AcademyHome from "../pages/AcademyHome";

const publishedCourses = [
  {
    id: "python",
    slug: "python-for-ai-machine-learning",
    title: "Python for AI and ML",
    shortDescription: "Explore data and machine learning.",
    durationWeeks: 12,
    language: "Python",
  },
  {
    id: "cpp",
    slug: "cpp-embedded-robotics",
    title: "C++ for Embedded Systems",
    shortDescription: "Connect code to hardware.",
    durationWeeks: 10,
    language: "C++",
  },
];

function renderHome() {
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <AcademyHome />
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe("public Academy course library", () => {
  beforeEach(() => {
    authState.current = {
      initializing: false,
      user: null,
      isAdmin: false,
      isSchoolAdmin: false,
      isTeacher: false,
    };
    fetchPublicCourses.mockResolvedValue(publishedCourses);
  });

  it("renders published course metadata and real course links", async () => {
    renderHome();

    const pythonLink = await screen.findByRole("link", {
      name: "View Python for AI and ML",
    });
    expect(pythonLink).toHaveAttribute(
      "href",
      "/courses/python-for-ai-machine-learning",
    );
    expect(screen.getByText("12 weeks")).toBeInTheDocument();
    expect(screen.getByText("Explore data and machine learning.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View C++ for Embedded Systems" }),
    ).toHaveAttribute("href", "/courses/cpp-embedded-robotics");
  });

  it("filters the course cards by subject", async () => {
    renderHome();

    const cppLink = await screen.findByRole("link", {
      name: "View C++ for Embedded Systems",
    });
    const catalog = cppLink.closest("section");
    fireEvent.click(within(catalog).getByRole("button", { name: "C++" }));

    expect(
      screen.getByRole("link", { name: "View C++ for Embedded Systems" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "View Python for AI and ML" }),
    ).not.toBeInTheDocument();
  });

  it("distinguishes an empty catalogue from a failed catalogue request", async () => {
    fetchPublicCourses.mockResolvedValueOnce([]);
    const { unmount } = renderHome();
    expect(
      await screen.findByText("No published courses are available for this subject yet."),
    ).toBeInTheDocument();
    unmount();

    fetchPublicCourses.mockRejectedValueOnce(new Error("database detail"));
    renderHome();
    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent("Published courses could not be loaded");
  });
});
