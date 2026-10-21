import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  adminGetAcademyStudentRequests,
  adminReviewAcademyStudentRequest,
} from "../lib/academy";

vi.mock("../lib/academy", () => ({
  adminGetAcademyStudentRequests: vi.fn(),
  adminReviewAcademyStudentRequest: vi.fn(),
}));

vi.mock("../hooks/useAutoRefresh", () => ({
  useAutoRefresh: vi.fn(),
}));

import AcademyStudentSignupRequests from "../components/academy/AcademyStudentSignupRequests";

const request = {
  id: "request-1",
  display_name: "Amina Student",
  email: "amina@example.test",
  created_at: "2026-10-20T10:00:00.000Z",
  academy_schools: { name: "CIMAI" },
  academy_courses: { title: "Python for AI" },
};

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("school-scoped student signup review", () => {
  it("shows the request and creates the account with a temporary password", async () => {
    adminGetAcademyStudentRequests
      .mockResolvedValueOnce({ data: [request], error: null })
      .mockResolvedValueOnce({ data: [], error: null });
    adminReviewAcademyStudentRequest.mockResolvedValue({
      data: {
        display_name: "Amina Student",
        registration_number: "ATE-26-140",
      },
      error: null,
    });

    render(<AcademyStudentSignupRequests scopeLabel="Assigned school" />);

    expect(await screen.findByText("amina@example.test")).toBeInTheDocument();
    expect(screen.getByText("CIMAI · Python for AI")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Temporary password for approval"), {
      target: { value: "TempPass1!" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Approve and create account" }),
    );

    await waitFor(() =>
      expect(adminReviewAcademyStudentRequest).toHaveBeenCalledWith({
        requestId: "request-1",
        password: "TempPass1!",
        reviewNote: "",
        approve: true,
      }),
    );
    expect(
      await screen.findByText(/ATE-26-140.*Share the temporary password securely/),
    ).toBeInTheDocument();
  });

  it("surfaces load errors and rejects only after confirmation", async () => {
    adminGetAcademyStudentRequests
      .mockResolvedValueOnce({
        data: null,
        error: new Error("Request queue unavailable"),
      })
      .mockResolvedValueOnce({ data: [request], error: null })
      .mockResolvedValueOnce({ data: [], error: null });
    adminReviewAcademyStudentRequest.mockResolvedValue({
      data: { rejected: true },
      error: null,
    });
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(<AcademyStudentSignupRequests />);
    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent("Request queue unavailable");

    fireEvent.click(screen.getByRole("button", { name: "Refresh requests" }));
    fireEvent.click(await screen.findByRole("button", { name: "Reject request" }));

    await waitFor(() =>
      expect(adminReviewAcademyStudentRequest).toHaveBeenCalledWith({
        requestId: "request-1",
        password: "",
        reviewNote: "",
        approve: false,
      }),
    );
    expect(window.confirm).toHaveBeenCalledWith(
      "Reject the account request for Amina Student?",
    );
  });
});
