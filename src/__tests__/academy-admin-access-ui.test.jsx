import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getAcademyAdminAccess } = vi.hoisted(() => ({
  getAcademyAdminAccess: vi.fn(),
}));

vi.mock("../lib/academy", () => ({
  adminCreateAcademyStaff: vi.fn(),
  adminUpdateAcademyUser: vi.fn(),
  getAcademyAdminAccess,
  setAcademyGrader: vi.fn(),
  setAcademySchoolAdmin: vi.fn(),
  setAcademyTeacherSignupSchool: vi.fn(),
  setAcademyUserRole: vi.fn(),
}));

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => ({ user: { id: "admin" }, isAdmin: true }),
}));

import AcademyAdminAccess from "../pages/AcademyAdminAccess";

const accountData = {
  profiles: [
    {
      id: "student-1",
      display_name: "Ada Learner",
      email: "ada@example.test",
      role: "student",
    },
    {
      id: "teacher-1",
      display_name: "Ben Teacher",
      email: "ben@example.test",
      role: "teacher",
    },
  ],
  graders: [],
  schoolAdmins: [],
  teacherSchools: [],
  staffAccounts: [],
  schools: [],
};

describe("Academy admin account filters", () => {
  beforeEach(() => {
    getAcademyAdminAccess.mockReset();
    getAcademyAdminAccess.mockResolvedValue({
      data: accountData,
      error: null,
    });
  });

  it("searches by email and filters the account list by role", async () => {
    render(
      <MemoryRouter>
        <AcademyAdminAccess />
      </MemoryRouter>,
    );

    await screen.findByText("2 accounts shown");
    fireEvent.change(screen.getByRole("searchbox", { name: "Search accounts" }), {
      target: { value: "ben@example.test" },
    });

    expect(await screen.findByText("1 account shown")).toBeInTheDocument();
    expect(screen.queryByText("Ada Learner")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(screen.getByText("2 accounts shown")).toBeInTheDocument());
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by role" }), {
      target: { value: "student" },
    });

    expect(await screen.findByText("1 account shown")).toBeInTheDocument();
    expect(screen.queryByText("Ben Teacher")).not.toBeInTheDocument();
  });
});
