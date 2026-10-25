import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AcademyCapstone from "../pages/AcademyCapstone";

const mocks = vi.hoisted(() => ({
  getState: vi.fn(),
  submit: vi.fn(),
  user: { id: "student-1" },
  from: vi.fn(),
  enrollmentResult: {
    data: [
      {
        course_id: "course-1",
        status: "active",
        academy_courses: { id: "course-1", title: "Python for AI and ML" },
      },
    ],
    error: null,
  },
  query: null,
}));

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => ({ user: mocks.user }),
}));

vi.mock("../lib/academy", () => ({
  getAcademyCourseCapstoneState: mocks.getState,
  submitAcademyCourseCapstone: mocks.submit,
}));

vi.mock("../lib/supabase", () => {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    in: vi.fn(),
    order: vi.fn(),
    then: (resolve) => resolve(mocks.enrollmentResult),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.in.mockReturnValue(query);
  query.order.mockReturnValue(query);
  mocks.query = query;
  return { supabase: { from: mocks.from.mockReturnValue(query) } };
});

function capstoneState(overrides = {}) {
  return {
    unlocked: true,
    completed_lessons: 12,
    total_lessons: 12,
    capstone: {
      id: "capstone-1",
      title: "Python final project",
      instructions: "Create a practical project using your course skills.",
      rubric: [{ criterion: "Working project", points: 100 }],
    },
    submission: null,
    certificate: null,
    ...overrides,
  };
}

function renderPage() {
  return render(
    <MemoryRouter>
      <AcademyCapstone />
    </MemoryRouter>,
  );
}

describe("course final project", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.enrollmentResult = {
      data: [
        {
          course_id: "course-1",
          status: "active",
          academy_courses: { id: "course-1", title: "Python for AI and ML" },
        },
      ],
      error: null,
    };
    mocks.getState.mockResolvedValue({
      data: capstoneState(),
      error: null,
    });
    mocks.submit.mockResolvedValue({ data: "submission-1", error: null });
  });

  it("keeps the project locked until all published lessons are complete", async () => {
    mocks.getState.mockResolvedValue({
      data: capstoneState({
        unlocked: false,
        completed_lessons: 4,
        total_lessons: 12,
      }),
      error: null,
    });
    renderPage();

    expect(await screen.findByText(/complete all 12 published lessons/i)).toBeInTheDocument();
    expect(screen.getByText(/completed 4 so far/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /submit final project/i })).not.toBeInTheDocument();
  });

  it("allows a completed student to submit the project and optional evidence link", async () => {
    renderPage();

    fireEvent.change(await screen.findByLabelText(/project title/i), {
      target: { value: "Classroom energy explorer" },
    });
    fireEvent.change(screen.getByLabelText(/project summary and evidence/i), {
      target: {
        value:
          "I built a small data project, tested its calculations with sample inputs, and explained how its results support the course learning goals.",
      },
    });
    fireEvent.change(screen.getByLabelText(/project link/i), {
      target: { value: "https://example.com/project" },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit final project/i }));

    await waitFor(() =>
      expect(mocks.submit).toHaveBeenCalledWith({
        courseId: "course-1",
        projectTitle: "Classroom energy explorer",
        projectSummary:
          "I built a small data project, tested its calculations with sample inputs, and explained how its results support the course learning goals.",
        artifactUrl: "https://example.com/project",
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/submitted for grading/i);
  });
});
