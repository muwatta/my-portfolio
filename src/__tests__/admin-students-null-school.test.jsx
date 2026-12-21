import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getAcademyTeacherStudents = vi.fn();
const assignAcademyStudentLevel = vi.fn();
const adminCreateAcademyStudent = vi.fn();
const adminGetAcademyStudentRequests = vi.fn();
const getAcademySchools = vi.fn();
const getAcademyTeacherCourses = vi.fn();
const authState = vi.hoisted(() => ({ isAdmin: true }));

vi.mock("../lib/academy", () => ({
  getAcademyTeacherStudents: (...args) => getAcademyTeacherStudents(...args),
  adminGetAcademyStudentRequests: (...args) =>
    adminGetAcademyStudentRequests(...args),
  assignAcademyStudentLevel: (...args) => assignAcademyStudentLevel(...args),
  adminCreateAcademyStudent: (...args) => adminCreateAcademyStudent(...args),
  getAcademySchools: (...args) => getAcademySchools(...args),
  getAcademyTeacherCourses: (...args) => getAcademyTeacherCourses(...args),
}));

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => authState,
}));

vi.mock("../lib/supabase", () => ({ supabase: null }));

vi.mock("../lib/utils", () => ({
  friendlyError: (_error, fallback) => fallback,
}));

import AcademyAdminStudents from "../pages/AcademyAdminStudents";

const school = { id: "school-1", name: "Example School", code: "EX" };

function student(overrides = {}) {
  return {
    id: "student-1",
    display_name: "Ade Student",
    role: "student",
    state: "Lagos",
    school_id: null,
    current_course_id: null,
    updated_at: "2026-01-01T00:00:00.000Z",
    academy_registration_codes: null,
    academy_schools: null,
    academy_courses: null,
    activity: { seconds: 0, lastActive: null },
    enrollment: null,
    completedLessons: 0,
    ...overrides,
  };
}

describe("AcademyAdminStudents", () => {
  beforeEach(() => {
    getAcademyTeacherStudents.mockReset();
    assignAcademyStudentLevel.mockReset();
    adminCreateAcademyStudent.mockReset();
    adminGetAcademyStudentRequests.mockResolvedValue({
      data: [],
      error: null,
    });
    authState.isAdmin = true;
    getAcademySchools.mockResolvedValue({ data: [school], error: null });
    getAcademyTeacherCourses.mockResolvedValue({
      data: [{ id: "course-1", title: "C++", is_active: true }],
      error: null,
    });
  });

  it("renders students that have no school and does not crash", async () => {
    getAcademyTeacherStudents.mockResolvedValue({
      data: {
        students: [
          student(),
          student({
            id: "student-2",
            display_name: "Bola Student",
            academy_schools: school,
            school_id: school.id,
          }),
          student({ id: "student-3", display_name: "Chidi Student" }),
        ],
        levels: [],
      },
      error: null,
      configured: true,
    });

    render(
      <MemoryRouter>
        <AcademyAdminStudents />
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getAllByText("Ade Student").length).toBeGreaterThan(0),
    );
    expect(screen.getAllByText("Bola Student").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Example School").length).toBeGreaterThan(0);
  });

  it("keeps student actions in a narrow-screen-safe column", async () => {
    getAcademyTeacherStudents.mockResolvedValue({
      data: { students: [student()], levels: [] },
      error: null,
      configured: true,
    });

    const { container } = render(
      <MemoryRouter>
        <AcademyAdminStudents />
      </MemoryRouter>,
    );

    const profileLink = await screen.findByRole("link", { name: "Profile" });
    const actions = profileLink.parentElement;
    const studentName = container.querySelector("article h2");

    expect(actions.className).toContain("flex-col");
    expect(actions.className).toContain("shrink-0");
    expect(studentName.className).toContain("break-words");
  });

  it("deduplicates the school filter when several students share a school", async () => {
    getAcademyTeacherStudents.mockResolvedValue({
      data: {
        students: [
          student({ id: "a", academy_schools: school, school_id: school.id }),
          student({ id: "b", academy_schools: school, school_id: school.id }),
          student({ id: "c" }),
        ],
        levels: [],
      },
      error: null,
      configured: true,
    });

    render(
      <MemoryRouter>
        <AcademyAdminStudents />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getAllByText("Ade Student").length).toBeGreaterThan(0));

    const schoolSelect = screen.getByLabelText(/filter by school/i);
    const options = Array.from(schoolSelect.querySelectorAll("option"));
    const exampleOptions = options.filter(
      (option) => option.textContent.includes("Example School"),
    );
    expect(exampleOptions).toHaveLength(1);
  });

  it("shows unassigned new members first and removes the marker once a class is assigned", async () => {
    getAcademyTeacherStudents
      .mockResolvedValueOnce({
      data: {
        students: [
          student({
            id: "assigned",
            display_name: "Assigned Student",
            awaitingClassAssignment: false,
          }),
          student({
            id: "waiting",
            display_name: "Waiting Student",
            awaitingClassAssignment: true,
          }),
        ],
        levels: [],
      },
      error: null,
      })
      .mockResolvedValueOnce({
        data: {
          students: [
            student({
              id: "assigned",
              display_name: "Assigned Student",
              awaitingClassAssignment: false,
            }),
            student({
              id: "waiting",
              display_name: "Waiting Student",
              awaitingClassAssignment: false,
            }),
          ],
          levels: [],
        },
        error: null,
      });

    const { container } = render(
      <MemoryRouter>
        <AcademyAdminStudents />
      </MemoryRouter>,
    );

    await screen.findAllByText("Waiting Student");
    const studentCards = Array.from(container.querySelectorAll("article")).filter(
      (card) => card.querySelector("h2"),
    );
    expect(
      studentCards.map((card) => card.querySelector("h2")?.textContent),
    ).toEqual(["Waiting Student", "Assigned Student"]);
    expect(
      screen.getAllByText("New member · waiting for a class"),
    ).toHaveLength(2);
    expect(
      studentCards[1].querySelector("span"),
    ).not.toHaveTextContent("New member");
    fireEvent.click(screen.getByRole("button", { name: "Refresh students" }));
    await waitFor(() =>
      expect(
        screen.queryByText("New member · waiting for a class"),
      ).not.toBeInTheDocument(),
    );
  });

  it("lets the superadmin create an active student and clears the temporary password", async () => {
    getAcademyTeacherStudents.mockResolvedValue({
      data: { students: [], levels: [] },
      error: null,
    });
    adminCreateAcademyStudent.mockResolvedValue({
      data: {
        display_name: "New Student",
        registration_number: "2026-0001",
      },
      error: null,
    });

    render(
      <MemoryRouter>
        <AcademyAdminStudents />
      </MemoryRouter>,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Add student manually" }),
    );
    fireEvent.change(screen.getByLabelText("Student full name"), {
      target: { value: "New Student" },
    });
    fireEvent.change(screen.getByLabelText("Student email"), {
      target: { value: "new@example.com" },
    });
    await screen.findByRole("option", { name: /Example School/ });
    fireEvent.change(screen.getByLabelText("School"), {
      target: { value: school.id },
    });
    fireEvent.change(screen.getByLabelText("Temporary password"), {
      target: { value: "StrongPass1!" },
    });
    fireEvent.change(screen.getByLabelText("Confirm temporary password"), {
      target: { value: "StrongPass1!" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Create student account" }),
    );

    await waitFor(() =>
      expect(adminCreateAcademyStudent).toHaveBeenCalledWith({
        displayName: "New Student",
        email: "new@example.com",
        password: "StrongPass1!",
        schoolId: school.id,
        courseId: "",
      }),
    );
    expect(
      await screen.findByText(/Registration number: 2026-0001/),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Temporary password")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Confirm temporary password"),
    ).not.toBeInTheDocument();
  });

  it("does not show manual account creation to non-superadmins", async () => {
    authState.isAdmin = false;
    getAcademyTeacherStudents.mockResolvedValue({
      data: { students: [], levels: [] },
      error: null,
    });

    render(
      <MemoryRouter>
        <AcademyAdminStudents />
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Registered students" })).toBeInTheDocument(),
    );
    expect(
      screen.queryByRole("button", { name: "Add student manually" }),
    ).not.toBeInTheDocument();
  });

  it("rejects mismatched temporary passwords before making a request", async () => {
    getAcademyTeacherStudents.mockResolvedValue({
      data: { students: [], levels: [] },
      error: null,
    });

    render(
      <MemoryRouter>
        <AcademyAdminStudents />
      </MemoryRouter>,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Add student manually" }),
    );
    fireEvent.change(screen.getByLabelText("Student full name"), {
      target: { value: "New Student" },
    });
    fireEvent.change(screen.getByLabelText("Student email"), {
      target: { value: "new@example.com" },
    });
    await screen.findByRole("option", { name: /Example School/ });
    fireEvent.change(screen.getByLabelText("School"), {
      target: { value: school.id },
    });
    fireEvent.change(screen.getByLabelText("Temporary password"), {
      target: { value: "StrongPass1!" },
    });
    fireEvent.change(screen.getByLabelText("Confirm temporary password"), {
      target: { value: "DifferentPass1!" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Create student account" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The temporary passwords do not match.",
    );
    expect(adminCreateAcademyStudent).not.toHaveBeenCalled();
  });
});
