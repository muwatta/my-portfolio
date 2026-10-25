import { describe, expect, it, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AcademyLeaderboard from "../pages/AcademyLeaderboard";
import { useAcademyAuth } from "../hooks/useAcademyAuth";
import {
  getAcademyWeeklyLeaderboard,
  getAcademyWeeklyLeaderboardAudit,
} from "../lib/academy";
import { fetchWithOfflineFallback } from "../lib/academyOffline";

vi.mock("../hooks/useAcademyAuth", () => ({ useAcademyAuth: vi.fn() }));
vi.mock("../lib/academy", () => ({
  getAcademyWeeklyLeaderboard: vi.fn(),
  getAcademyWeeklyLeaderboardAudit: vi.fn(),
  invalidateAcademyCache: vi.fn(),
}));
vi.mock("../lib/academyOffline", () => ({
  fetchWithOfflineFallback: vi.fn(),
}));
vi.mock("../lib/supabase", () => ({ supabase: null }));

const ROWS = [
  { student_id: "s1", display_name: "Ada", points: 900, rank: 1 },
  { student_id: "s2", display_name: "Ben", points: 400, rank: 2 },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <AcademyLeaderboard />
    </MemoryRouter>,
  );
}

describe("an administrator reading the leaderboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAcademyWeeklyLeaderboard.mockResolvedValue(ROWS);
    getAcademyWeeklyLeaderboardAudit.mockResolvedValue(
      [
        ...ROWS.map((row) => ({
          ...row,
          course_title: "Python",
          active_seconds: 3720,
          last_active_at: "2026-10-25T06:00:00.000Z",
          period_starts_at: "2026-10-19T00:00:00.000Z",
          period_ends_at: "2026-10-26T00:00:00.000Z",
        })),
        {
          student_id: "s3",
          display_name: "Cy",
          points: 0,
          rank: 3,
          course_title: null,
          active_seconds: 0,
          period_active_seconds: 0,
          last_active_at: null,
        },
      ],
    );
    fetchWithOfflineFallback.mockImplementation(async ({ fetcher }) => ({
      data: await fetcher(),
      error: null,
      offline: false,
      configured: true,
    }));
  });

  it("shows staff all scoped students with score and audit timing", async () => {
    useAcademyAuth.mockReturnValue({
      user: { id: "admin-1" },
      isAdmin: true,
      isTeacher: false,
    });
    renderPage();

    await waitFor(() => expect(screen.getByText("Ada")).toBeInTheDocument());
    expect(screen.getByText("Ben")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /all students in your access scope/i })).toBeInTheDocument();
    expect(screen.getAllByText("1h 2m")).toHaveLength(2);
    expect(screen.getAllByText("Python")).toHaveLength(2);
    expect(screen.getByText("5 points")).toBeInTheDocument();
    expect(screen.getByText("Score ÷ 10, rounded")).toBeInTheDocument();
    expect(screen.queryByText(/your rank/i)).not.toBeInTheDocument();
    expect(screen.getByText(/3 students ranked/i)).toBeInTheDocument();
    expect(screen.getByText(/no recorded activity/i)).toBeInTheDocument();
    expect(getAcademyWeeklyLeaderboardAudit).toHaveBeenCalled();
  });

  it("still marks a student who is on the board as themselves", async () => {
    useAcademyAuth.mockReturnValue({
      user: { id: "s1" },
      isAdmin: false,
      isTeacher: false,
    });
    renderPage();

    await waitFor(() => expect(screen.getByText(/your rank/i)).toBeInTheDocument());
    // Rank and the personal marker are separate nested text nodes.
    expect(
      screen.getByText(
        (_, node) =>
          node?.textContent?.replace(/\s+/g, " ").trim() === "Rank 1 · you",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/students ranked/i)).not.toBeInTheDocument();
  });

  it("shows students only the ten highest-ranked learners", async () => {
    getAcademyWeeklyLeaderboard.mockResolvedValue([
      ...ROWS,
      ...Array.from({ length: 9 }, (_, index) => ({
        student_id: `s${index + 3}`,
        display_name: `Student ${index + 3}`,
        points: 300 - index,
        rank: index + 3,
      })),
      { student_id: "s12", display_name: "Student 12", points: 1, rank: 11 },
    ]);
    useAcademyAuth.mockReturnValue({
      user: { id: "student-1" },
      isAdmin: false,
      isTeacher: false,
    });
    renderPage();

    expect(await screen.findByText(/student 10/i)).toBeInTheDocument();
    expect(screen.queryByText(/student 12/i)).not.toBeInTheDocument();
  });

  it("gives teachers their full audit list rather than the student top ten", async () => {
    getAcademyWeeklyLeaderboardAudit.mockResolvedValue([
      ...ROWS,
      ...Array.from({ length: 10 }, (_, index) => ({
        student_id: `s${index + 3}`,
        display_name: `Student ${index + 3}`,
        points: 300 - index,
        rank: index + 3,
        active_seconds: 1800,
        course_title: "Python",
      })),
    ]);
    useAcademyAuth.mockReturnValue({
      user: { id: "teacher-1" },
      isAdmin: false,
      isTeacher: true,
    });
    renderPage();
    expect(await screen.findByText("Student 12")).toBeInTheDocument();
    expect(getAcademyWeeklyLeaderboardAudit).toHaveBeenCalled();
  });

  it("still limits student views to the ten highest-ranked students", async () => {
    useAcademyAuth.mockReturnValue({
      user: { id: "student-1" },
      isAdmin: false,
      isTeacher: false,
    });
    getAcademyWeeklyLeaderboard.mockResolvedValue([
      ...ROWS,
      ...Array.from({ length: 9 }, (_, index) => ({
        student_id: `s${index + 3}`,
        display_name: `Student ${index + 3}`,
        points: 300 - index,
        rank: index + 3,
      })),
      { student_id: "s12", display_name: "Student 12", points: 1, rank: 11 },
    ]);
    renderPage();

    expect(await screen.findByText(/student 10/i)).toBeInTheDocument();
    expect(screen.queryByText(/student 12/i)).not.toBeInTheDocument();
    expect(getAcademyWeeklyLeaderboardAudit).not.toHaveBeenCalled();
  });

  it("links students from the empty state to lessons and practice", async () => {
    getAcademyWeeklyLeaderboard.mockResolvedValue([]);
    useAcademyAuth.mockReturnValue({
      user: { id: "s-new" },
      isAdmin: false,
      isTeacher: false,
    });
    renderPage();

    expect(
      await screen.findByRole("heading", { name: /your first win is waiting/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /go to lessons/i })).toHaveAttribute(
      "href",
      "/academy/lessons",
    );
    expect(screen.getByRole("link", { name: /start practice/i })).toHaveAttribute(
      "href",
      "/academy/practice",
    );
  });

  it("does not claim a cohort size before the rows arrive", async () => {
    getAcademyWeeklyLeaderboardAudit.mockResolvedValue([]);
    fetchWithOfflineFallback.mockImplementation(async ({ fetcher }) => ({
      data: await fetcher(),
      error: null,
      offline: false,
      configured: true,
    }));
    useAcademyAuth.mockReturnValue({
      user: { id: "admin-1" },
      isAdmin: true,
      isTeacher: false,
    });
    renderPage();

    await waitFor(() =>
      expect(screen.getByText(/no verified activity yet/i)).toBeInTheDocument(),
    );
    expect(
      screen.getByRole("heading", { name: /no student points yet/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /go to lessons/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /start practice/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/students ranked/i)).not.toBeInTheDocument();
  });
});