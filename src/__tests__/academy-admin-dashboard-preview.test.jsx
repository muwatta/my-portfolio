import { readFileSync } from "node:fs";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getAcademyAdminOverview } from "../lib/academy";

const adminDashboard = readFileSync(
  "src/pages/AcademyAdminDashboard.jsx",
  "utf8",
);

vi.mock("../lib/academy", () => ({
  getAcademyWeeklyLeaderboardAudit: vi.fn().mockResolvedValue({
    data: [],
    error: null,
  }),
  invalidateAcademyCache: vi.fn(),
  getAcademyAdminOverview: vi.fn().mockResolvedValue({
    data: {
      students: 8,
      teachers: 2,
      courses: 2,
      publishedCourses: 2,
      activeLearners: 3,
      verifiedPoints: 120,
      learningSeconds: 3600,
      pendingSubmissions: 1,
      gradedSubmissions: 7,
      overdueAssignments: 0,
    },
    error: null,
  }),
}));

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => ({
    user: { id: "admin-1" },
    isConfigured: true,
    isAdmin: true,
    isSchoolAdmin: false,
    isTeacher: false,
  }),
}));

vi.mock("../hooks/useAutoRefresh", () => ({
  useAutoRefresh: (callback) => {
    useEffect(() => {
      callback();
    }, [callback]);
  },
}));

import AcademyAdminDashboard from "../pages/AcademyAdminDashboard";

afterEach(() => {
  vi.clearAllMocks();
});

describe("admin course preview shortcuts", () => {
  it("keeps the dark dashboard header text and refresh controls readable in light mode", async () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <AcademyAdminDashboard />
        </MemoryRouter>
      </HelmetProvider>,
    );

    await screen.findByText("Students");
    const header = screen.getByRole("banner");
    expect(header).toHaveClass("always-dark");
    expect(
      screen.getByText(
        "Follow learner activity, keep submissions moving, and guide the Academy from one place.",
      ),
    ).toHaveClass("text-slate-300");
    expect(screen.getByText(/Updated/)).toHaveClass("text-slate-300");
    expect(screen.getByRole("button", { name: "Refresh now" })).toHaveClass(
      "!text-white",
    );
  });

  it("links directly to both learner-style course previews", async () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <AcademyAdminDashboard />
        </MemoryRouter>
      </HelmetProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /see what students see/i }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByRole("link", { name: /python for young innovators/i }),
    ).toHaveAttribute(
      "href",
      "/academy/admin/previews/python-for-ai-machine-learning",
    );
    expect(
      screen.getByRole("link", { name: /c\+\+ for embedded systems & robotics/i }),
    ).toHaveAttribute(
      "href",
      "/academy/admin/previews/cpp-embedded-robotics",
    );
  });

  it("shows learner, staff, course and assessment statistics", async () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <AcademyAdminDashboard />
        </MemoryRouter>
      </HelmetProvider>,
    );

    expect(await screen.findByRole("heading", { name: "Academy statistics" }))
      .toBeInTheDocument();
    for (const label of [
      "Students",
      "Teachers",
      "Published courses",
      "Active learners",
      "Pending submissions",
      "Graded submissions",
      "Past-due assignments",
      "Verified points",
      "Learning time",
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(
      screen.getByText("Students active in the last 15 minutes"),
    ).toBeInTheDocument();
  });

  it("links each statistic to its relevant admin workspace", async () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <AcademyAdminDashboard />
        </MemoryRouter>
      </HelmetProvider>,
    );

    const destinations = {
      Students: "/academy/admin/students",
      Teachers: "/academy/admin/access",
      "Published courses": "/academy/admin/content",
      "Active learners": "/academy/admin/analytics",
      "Pending submissions": "/academy/admin/submissions",
      "Graded submissions": "/academy/admin/submissions",
      "Past-due assignments": "/academy/admin/assignments",
      "Verified points": "/academy/admin/leaderboard",
      "Learning time": "/academy/admin/analytics",
    };

    for (const [label, destination] of Object.entries(destinations)) {
      expect(
        await screen.findByRole("link", {
          name: new RegExp(`^${label}:`),
        }),
      ).toHaveAttribute("href", destination);
    }
  });

  it("keeps the superadmin overview readable from phone through wide desktop", () => {
    expect(adminDashboard).toMatch(
      /grid gap-3 sm:grid-cols-2 2xl:grid-cols-4/,
    );
    expect(adminDashboard).toMatch(
      /mt-3 grid gap-3 sm:grid-cols-2 2xl:grid-cols-5/,
    );
    expect(adminDashboard).toMatch(/p-4 text-white shadow-xl sm:p-8/);
  });

  it("keeps course previews available if the admin metrics fail", async () => {
    getAcademyAdminOverview.mockResolvedValueOnce({
      data: null,
      error: new Error("Metrics unavailable"),
    });

    render(
      <MemoryRouter>
        <AcademyAdminDashboard />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /admin data could not be loaded/i,
    );
    expect(
      screen.getByRole("link", { name: /python for young innovators/i }),
    ).toHaveAttribute(
      "href",
      "/academy/admin/previews/python-for-ai-machine-learning",
    );
  });
});
