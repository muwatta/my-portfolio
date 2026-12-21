import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const childSafetyApi = vi.hoisted(() => ({
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
  acknowledge: vi.fn(),
}));

vi.mock("../lib/academyChildSafety", () => ({
  getAcademyChildSocialSettings: (...args) =>
    childSafetyApi.getSettings(...args),
  updateAcademyChildSocialSettings: (...args) =>
    childSafetyApi.updateSettings(...args),
}));

import AcademyChildSafetyControls from "../components/academy/AcademyChildSafetyControls";
import AcademySocialSafetyNotice from "../components/academy/AcademySocialSafetyNotice";

describe("Academy child safety controls", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    childSafetyApi.getSettings.mockResolvedValue({
      data: {
        age_status: "unreviewed",
        guardian_consent_verified_at: null,
        guardian_consent_verified_by: null,
        direct_messages_enabled: false,
        live_rooms_enabled: false,
        voice_notes_enabled: false,
      },
      error: null,
    });
    childSafetyApi.updateSettings.mockResolvedValue({
      data: {
        age_status: "under_13",
        guardian_consent_verified_at: "2026-12-21T00:00:00.000Z",
        guardian_consent_verified_by: "admin-1",
        direct_messages_enabled: true,
        live_rooms_enabled: false,
        voice_notes_enabled: false,
      },
      error: null,
    });
  });

  it("keeps child social features disabled until external guardian consent is verified", async () => {
    render(<AcademyChildSafetyControls studentId="student-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Safety and consent settings" }));

    await screen.findByLabelText("Account age review");
    fireEvent.change(screen.getByLabelText("Account age review"), {
      target: { value: "under_13" },
    });

    const directMessages = screen.getByRole("checkbox", {
      name: "Direct messages",
    });
    expect(directMessages).toBeDisabled();

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /I verified that guardian consent/i,
      }),
    );
    expect(directMessages).toBeEnabled();

    fireEvent.click(directMessages);
    fireEvent.click(screen.getByRole("button", { name: "Save safety settings" }));

    await waitFor(() =>
      expect(childSafetyApi.updateSettings).toHaveBeenCalledWith(
        "student-1",
        expect.objectContaining({
          age_status: "under_13",
          guardian_consent_verified: true,
          direct_messages_enabled: true,
        }),
      ),
    );
    expect(await screen.findByText("Safety settings saved.")).toBeInTheDocument();
  });

  it("shows a safety reminder before enabling an approved child's social features", async () => {
    const acknowledge = vi.fn();
    render(
      <AcademySocialSafetyNotice
        feature="direct_messages"
        safety={{
          status: {
            age_status: "under_13",
            guardian_consent_verified: true,
            direct_messages_enabled: true,
            safety_reminder_acknowledged: false,
            safety_reminder_required: true,
          },
          loading: false,
          error: "",
          acknowledging: false,
          acknowledge,
        }}
      />,
    );

    expect(
      screen.getByText(/Do not share your address, phone number, passwords/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "I understand" }));
    expect(acknowledge).toHaveBeenCalledOnce();
  });

  it("fails closed while the account age review is missing", () => {
    render(
      <AcademySocialSafetyNotice
        feature="live_rooms"
        safety={{
          status: {
            age_status: "unreviewed",
            can_use_live_rooms: false,
          },
          loading: false,
          error: "",
          acknowledging: false,
          acknowledge: vi.fn(),
        }}
      />,
    );

    expect(
      screen.getByText(/unavailable until your school administrator reviews/i),
    ).toBeInTheDocument();
  });
});
