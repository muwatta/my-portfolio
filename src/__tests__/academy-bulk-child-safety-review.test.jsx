import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const bulkReviewApi = vi.hoisted(() => ({
  bulkReview: vi.fn(),
  getReviewSummary: vi.fn(),
}));

vi.mock("../lib/academyChildSafety", () => ({
  bulkReviewAcademyChildSocialSettings: (...args) =>
    bulkReviewApi.bulkReview(...args),
  getAcademySchoolChildSafetySummary: (...args) =>
    bulkReviewApi.getReviewSummary(...args),
}));

import AcademyBulkChildSafetyReview from "../components/academy/AcademyBulkChildSafetyReview";

const students = [
  {
    id: "student-1",
    display_name: "Amina Yusuf",
    current_course_id: "python",
    course_title: "Python",
  },
  {
    id: "student-2",
    display_name: "Bola Ade",
    current_course_id: "python",
    course_title: "Python",
  },
  {
    id: "student-3",
    display_name: "Chika Obi",
    current_course_id: "cpp",
    course_title: "C++",
  },
];

const courses = [
  { id: "python", title: "Python" },
  { id: "cpp", title: "C++" },
];

describe("bulk Academy child-safety review", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    bulkReviewApi.getReviewSummary
      .mockResolvedValueOnce({
        data: {
          unreviewed_count: 2,
          students: students.map((student) => ({
            student_id: student.id,
            age_status: "unreviewed",
          })),
        },
        error: null,
      })
      .mockResolvedValue({
        data: {
          unreviewed_count: 1,
          students: students.map((student) => ({
            student_id: student.id,
            age_status: student.id === "student-1" ? "under_13" : "unreviewed",
          })),
        },
        error: null,
      });
    bulkReviewApi.bulkReview.mockResolvedValue({
      data: { updated_count: 2, rejected_ids: [] },
      error: null,
    });
  });

  it("filters by course, confirms every selected name, and does not send consent or feature grants", async () => {
    render(
      <AcademyBulkChildSafetyReview
        schoolId="school-1"
        students={students}
        courses={courses}
      />,
    );

    expect(
      await screen.findByText("2 student(s) remain unreviewed."),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Filter students by course"), {
      target: { value: "python" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select all 2 unreviewed student(s) in this filter",
      }),
    );
    fireEvent.change(screen.getByLabelText("Explicitly choose an age group"), {
      target: { value: "under_13" },
    });

    expect(
      screen.getByText(/will not record guardian consent/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Review selected students" }));

    expect(
      screen.getByRole("heading", { name: "Confirm age-group review" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Amina Yusuf")).toBeInTheDocument();
    expect(screen.getByText("Bola Ade")).toBeInTheDocument();
    expect(screen.queryByText("Chika Obi")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm age review" }));

    await waitFor(() =>
      expect(bulkReviewApi.bulkReview).toHaveBeenCalledWith(
        "school-1",
        ["student-1", "student-2"],
        "under_13",
      ),
    );
    expect(
      await screen.findByText("2 student(s) updated."),
    ).toBeInTheDocument();
    expect(bulkReviewApi.getReviewSummary).toHaveBeenCalledTimes(2);
  });

  it("keeps reviewed students disabled unless explicitly rolling them back to unreviewed", async () => {
    bulkReviewApi.getReviewSummary.mockReset().mockResolvedValue({
      data: {
        unreviewed_count: 1,
        students: [
          { student_id: "student-1", age_status: "under_13" },
          { student_id: "student-2", age_status: "unreviewed" },
          { student_id: "student-3", age_status: "13_or_older" },
        ],
      },
      error: null,
    });
    bulkReviewApi.bulkReview.mockResolvedValue({
      data: { updated_count: 1, rejected_ids: [] },
      error: null,
    });
    render(
      <AcademyBulkChildSafetyReview
        schoolId="school-1"
        students={students}
        courses={courses}
      />,
    );

    await screen.findByText("1 student(s) remain unreviewed.");
    expect(screen.getByLabelText("Explicitly choose an age group")).toHaveValue("");
    expect(
      screen.getByRole("button", { name: "Review selected students" }),
    ).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Explicitly choose an age group"), {
      target: { value: "under_13" },
    });
    expect(screen.getAllByText("Reviewed individually")[0]).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")[1]).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Explicitly choose an age group"), {
      target: { value: "unreviewed" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /Allow selecting reviewed students to reset them/i,
      }),
    );
    expect(screen.getAllByRole("checkbox")[1]).toBeEnabled();
    fireEvent.click(screen.getAllByRole("checkbox")[1]);
    fireEvent.click(screen.getByRole("button", { name: "Review selected students" }));

    expect(screen.getByText("Amina Yusuf")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm age review" }));

    await waitFor(() =>
      expect(bulkReviewApi.bulkReview).toHaveBeenCalledWith(
        "school-1",
        ["student-1"],
        "unreviewed",
      ),
    );
  });

  it("keeps select-all limited to unreviewed students", async () => {
    bulkReviewApi.getReviewSummary.mockReset().mockResolvedValue({
      data: {
        unreviewed_count: 1,
        students: [
          { student_id: "student-1", age_status: "under_13" },
          { student_id: "student-2", age_status: "unreviewed" },
          { student_id: "student-3", age_status: "13_or_older" },
        ],
      },
      error: null,
    });
    render(
      <AcademyBulkChildSafetyReview
        schoolId="school-1"
        students={students}
        courses={courses}
      />,
    );

    await screen.findByText("1 student(s) remain unreviewed.");
    expect(
      screen.getByRole("checkbox", {
        name: "Select all 1 unreviewed student(s) in this filter",
      }),
    ).toBeEnabled();
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select all 1 unreviewed student(s) in this filter",
      }),
    );
    expect(screen.getAllByRole("checkbox")[1]).toBeDisabled();
    expect(screen.getAllByRole("checkbox")[2]).toBeChecked();
    expect(screen.getAllByRole("checkbox")[3]).toBeDisabled();
  });
});
