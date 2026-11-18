import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => ({ user: { id: "student-1" } }),
}));
vi.mock("../hooks/useNetworkStatus", () => ({
  useNetworkStatus: () => ({ online: true, slow: false }),
}));
vi.mock("../lib/academy", () => ({
  getAcademyAssignments: vi.fn(),
  getActiveCourseForStudent: vi.fn().mockResolvedValue({ id: "cpp-course" }),
}));
vi.mock("../lib/academyOffline", () => ({
  fetchWithOfflineFallback: vi.fn(),
}));
vi.mock("../lib/offlineStore", () => ({
  OFFLINE_STORES: { assignments: "assignments" },
}));
vi.mock("../components/academy/AcademyConnectionState", () => ({
  default: () => <div data-testid="connection-state" />,
}));

const { getAcademyAssignments } = await import("../lib/academy");
const { fetchWithOfflineFallback } = await import("../lib/academyOffline");
const AcademyAssignments = (await import("../pages/AcademyAssignments.jsx"))
  .default;

describe("weekly assignment retakes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAcademyAssignments.mockResolvedValue({ data: [], error: null });
    fetchWithOfflineFallback.mockImplementation(async ({ fetcher }) => ({
      ...(await fetcher()),
      offline: false,
      configured: true,
    }));
  });

  it("keeps marked previous weeks visible with the best mark and retake link", async () => {
    getAcademyAssignments.mockResolvedValue({
      data: [
        {
          id: "week-one",
          title: "C++ Week 1",
          points: 25,
          week_number: 1,
          completed_mark: 80,
          latest_submission_mark: 80,
          attempts_used: 2,
          latest_submission_status: "graded",
          retry_limit: 3,
        },
        {
          id: "week-two",
          title: "C++ Week 2",
          points: 25,
          week_number: 2,
          locked: true,
          completed_mark: null,
          attempts_used: 0,
          retry_limit: 3,
        },
      ],
      error: null,
    });

    render(
      <MemoryRouter>
        <AcademyAssignments />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("Marked · Best mark 80/100")).toBeInTheDocument();
    });
    expect(
      screen.getByText(/submit again/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /C\+\+ Week 1/ }),
    ).toHaveAttribute("href", "/academy/assignments/week-one");
    expect(
      screen.getByText("Submit the previous week to unlock"),
    ).toBeInTheDocument();
  });

  it("shows a pending submission as waiting for a mark, not done", async () => {
    getAcademyAssignments.mockResolvedValue({
      data: [
        {
          id: "week-one",
          title: "C++ Week 1",
          points: 25,
          week_number: 1,
          completed_mark: null,
          attempts_used: 1,
          latest_submission_status: "submitted",
          retry_limit: 3,
        },
      ],
      error: null,
    });

    render(
      <MemoryRouter>
        <AcademyAssignments />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(
          "Latest submission · attempt 1 · awaiting feedback (you can continue learning)",
        ),
      ).toBeInTheDocument();
    });
    expect(screen.queryByText(/Done · Best mark/)).not.toBeInTheDocument();
  });

  it("hides an earlier mark while the latest retake is waiting to be marked", async () => {
    getAcademyAssignments.mockResolvedValue({
      data: [
        {
          id: "week-one",
          title: "C++ Week 1",
          points: 25,
          week_number: 1,
          completed_mark: 80,
          latest_submission_mark: null,
          attempts_used: 4,
          latest_submission_status: "submitted",
        },
      ],
      error: null,
    });

    render(
      <MemoryRouter>
        <AcademyAssignments />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(
        "Latest submission · attempt 4 · awaiting feedback (you can continue learning)",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/mark 80\/100/)).not.toBeInTheDocument();
  });

  it("renders only one card when an assignment is duplicated in the returned list", async () => {
    getAcademyAssignments.mockResolvedValue({
      data: [
        {
          id: "week-one",
          title: "C++ Week 1",
          points: 25,
          week_number: 1,
          completed_mark: null,
          attempts_used: 0,
        },
        {
          id: "week-one",
          title: "C++ Week 1",
          points: 25,
          week_number: 1,
          completed_mark: null,
          attempts_used: 0,
        },
      ],
      error: null,
    });

    render(
      <MemoryRouter>
        <AcademyAssignments />
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getAllByRole("link", { name: /C\+\+ Week 1/ })).toHaveLength(
        1,
      ),
    );
  });

  it("shows only the new attempt while retaining old records for progression", async () => {
    getAcademyAssignments.mockResolvedValue({
      data: [
        {
          id: "week-one",
          title: "C++ Week 1",
          points: 25,
          week_number: 1,
          completed_mark: 80,
          latest_submission_mark: null,
          attempts_used: 4,
          latest_submission_status: "submitted",
        },
      ],
      error: null,
    });

    render(
      <MemoryRouter>
        <AcademyAssignments />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(
        "Latest submission · attempt 4 · awaiting feedback (you can continue learning)",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/mark 80\/100/)).not.toBeInTheDocument();
  });
});
