import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authState = vi.hoisted(() => ({ current: {} }));

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => authState.current,
}));

import AcademyAdminGuard from "../components/academy/AcademyAdminGuard";
import AcademyStudentGuard from "../components/academy/AcademyStudentGuard";

function AdminPage() {
  return <p>Admin students page</p>;
}
function StudentPage() {
  return <p>Student dashboard</p>;
}
function AdminOverview() {
  return <p>Admin overview</p>;
}

describe("Academy route guards", () => {
  beforeEach(() => {
    authState.current = { isConfigured: true };
  });

  it("keeps an admin on the page they refreshed", async () => {
    // First render: session restored but the profile has not resolved yet.
    // This is the exact frame that used to bounce the user away.
    authState.current = {
      isConfigured: true,
      initializing: true,
      user: { id: "u1" },
      isAdmin: false,
      isTeacher: false,
    };

    const { rerender } = render(
      <MemoryRouter initialEntries={["/academy/admin/students"]}>
        <Routes>
          <Route
            path="/academy/admin"
            element={
              <AcademyAdminGuard>
                <Outlet />
              </AcademyAdminGuard>
            }
          >
            <Route path="/academy/admin/students" element={<AdminPage />} />
            <Route path="/academy/admin" element={<AdminOverview />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByText("Admin students page")).toBeNull();

    authState.current = {
      isConfigured: true,
      initializing: false,
      user: { id: "u1" },
      isAdmin: true,
      isTeacher: false,
    };
    rerender(
      <MemoryRouter initialEntries={["/academy/admin/students"]}>
        <Routes>
          <Route
            path="/academy/admin"
            element={
              <AcademyAdminGuard>
                <Outlet />
              </AcademyAdminGuard>
            }
          >
            <Route path="/academy/admin/students" element={<AdminPage />} />
            <Route path="/academy/admin" element={<AdminOverview />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getByText("Admin students page")).toBeInTheDocument(),
    );
    expect(screen.queryByText("Admin overview")).toBeNull();
  });

  it("allows a teacher to open their own learning space", async () => {
    authState.current = {
      isConfigured: true,
      initializing: false,
      user: { id: "u1" },
      isAdmin: false,
      isTeacher: true,
      isSchoolAdmin: false,
      isGrader: false,
    };

    render(
      <MemoryRouter initialEntries={["/academy/dashboard"]}>
        <Routes>
          <Route
            path="/academy/dashboard"
            element={
              <AcademyStudentGuard>
                <Outlet />
              </AcademyStudentGuard>
            }
          >
            <Route path="/academy/dashboard" element={<StudentPage />} />
          </Route>
          <Route path="/academy/teacher" element={<p>Teacher home</p>} />
          <Route path="/academy/admin" element={<AdminOverview />} />
          <Route path="/academy/grading" element={<p>Grading workspace</p>} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getByText("Student dashboard")).toBeInTheDocument(),
    );
    expect(screen.queryByText("Teacher home")).toBeNull();
  });

  it("allows a school administrator to open their own learning space", async () => {
    authState.current = {
      isConfigured: true,
      initializing: false,
      user: { id: "u1" },
      isAdmin: false,
      isSchoolAdmin: true,
      isTeacher: false,
      isGrader: false,
    };

    render(
      <MemoryRouter initialEntries={["/academy/dashboard"]}>
        <Routes>
          <Route
            path="/academy/dashboard"
            element={
              <AcademyStudentGuard>
                <Outlet />
              </AcademyStudentGuard>
            }
          >
            <Route path="/academy/dashboard" element={<StudentPage />} />
          </Route>
          <Route path="/academy/school-admin" element={<p>School admin home</p>} />
          <Route path="/academy/grading" element={<p>Grading workspace</p>} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getByText("Student dashboard")).toBeInTheDocument(),
    );
    expect(screen.queryByText("School admin home")).toBeNull();
  });

  it("redirects an appointed grader to the grading workspace", async () => {
    authState.current = {
      isConfigured: true,
      initializing: false,
      user: { id: "u1" },
      isAdmin: false,
      isSchoolAdmin: false,
      isGrader: true,
    };

    render(
      <MemoryRouter initialEntries={["/academy/dashboard"]}>
        <Routes>
          <Route
            path="/academy/dashboard"
            element={
              <AcademyStudentGuard>
                <Outlet />
              </AcademyStudentGuard>
            }
          >
            <Route path="/academy/dashboard" element={<StudentPage />} />
          </Route>
          <Route path="/academy/grading" element={<p>Grading workspace</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("Grading workspace")).toBeInTheDocument();
    expect(screen.queryByText("Student dashboard")).toBeNull();
  });

  it("redirects the superadmin to the management dashboard", async () => {
    authState.current = {
      isConfigured: true,
      initializing: false,
      isAdmin: true,
      isSchoolAdmin: false,
      isTeacher: false,
      isGrader: false,
    };

    render(
      <MemoryRouter initialEntries={["/academy/dashboard"]}>
        <Routes>
          <Route
            path="/academy/dashboard"
            element={
              <AcademyStudentGuard>
                <Outlet />
              </AcademyStudentGuard>
            }
          >
            <Route path="/academy/dashboard" element={<StudentPage />} />
          </Route>
          <Route path="/academy/admin" element={<AdminOverview />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getByText("Admin overview")).toBeInTheDocument(),
    );
    expect(screen.queryByText("Student dashboard")).toBeNull();
  });

  it("does not treat an unverified admin role as a student during a connection failure", async () => {
    authState.current = {
      isConfigured: true,
      initializing: false,
      isAdmin: null,
      isSchoolAdmin: null,
      isGrader: null,
      error: new Error("Connection failed"),
    };

    render(
      <MemoryRouter initialEntries={["/academy/dashboard"]}>
        <Routes>
          <Route
            path="/academy/dashboard"
            element={
              <AcademyStudentGuard>
                <Outlet />
              </AcademyStudentGuard>
            }
          >
            <Route path="/academy/dashboard" element={<StudentPage />} />
          </Route>
          <Route path="/academy/admin" element={<AdminOverview />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", {
        name: "We couldn’t verify your Academy access",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Student dashboard")).toBeNull();
    expect(screen.queryByText("Admin overview")).toBeNull();
  });
});
