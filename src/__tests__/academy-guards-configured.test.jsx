import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const state = vi.hoisted(() => ({
  initializing: false,
  user: null,
  profile: null,
  updateProfile: vi.fn(),
  loading: false,
  profileLoading: false,
  error: null,
  role: null,
  isAdmin: false,
  isSchoolAdmin: false,
  isTeacher: false,
  isStudent: false,
  signIn: vi.fn(),
  signUp: vi.fn(),
  resendConfirmation: vi.fn(),
  sendPasswordReset: vi.fn(),
  updatePassword: vi.fn(),
  signOut: vi.fn(),
  isConfigured: true,
}));

const mockRpc = vi.hoisted(() => vi.fn(() => Promise.resolve({ data: true, error: null })));

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => state,
}));

vi.mock("../lib/supabase", () => ({
  isSupabaseConfigured: true,
  supabase: { rpc: mockRpc },
}));

import AcademyGuard from "../components/academy/AcademyGuard";
import AcademyGraderGuard from "../components/academy/AcademyGraderGuard";
import AcademyAdminGuard from "../components/academy/AcademyAdminGuard";
import AcademyTeacherGuard from "../components/academy/AcademyTeacherGuard";
import AcademySchoolAdminGuard from "../components/academy/AcademySchoolAdminGuard";
import AcademyStudentGuard from "../components/academy/AcademyStudentGuard";

function renderGuarded({ guard, allowed = "Academy content" }) {
  return render(
    <MemoryRouter initialEntries={["/academy"]}>
      <Routes>
        <Route path="/academy" element={guard}>
          <Route index element={<div>{allowed}</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("Academy guards configured path", () => {
  it("renders academy content for an authenticated user when configured", () => {
    state.isConfigured = true;
    state.initializing = false;
    state.user = { id: "u1" };

    renderGuarded({ guard: <AcademyGuard />, allowed: "Academy content" });

    expect(screen.getByText("Academy content")).toBeInTheDocument();
  });

  it("renders the student learning space when configured and student authorized", () => {
    state.isConfigured = true;
    state.initializing = false;
    state.user = { id: "u1" };
    state.isAdmin = false;
    state.isSchoolAdmin = false;

    renderGuarded({ guard: <AcademyStudentGuard />, allowed: "Academy content" });

    expect(screen.getByText("Academy content")).toBeInTheDocument();
  });

  it("renders teacher content when configured and teacher authorized", () => {
    state.isConfigured = true;
    state.initializing = false;
    state.user = { id: "u1" };
    state.isTeacher = true;
    state.isAdmin = false;
    state.isSchoolAdmin = false;

    renderGuarded({ guard: <AcademyTeacherGuard />, allowed: "Academy content" });

    expect(screen.getByText("Academy content")).toBeInTheDocument();
  });

  it("renders school admin content when configured and school admin authorized", () => {
    state.isConfigured = true;
    state.initializing = false;
    state.user = { id: "u1" };
    state.isSchoolAdmin = true;

    renderGuarded({ guard: <AcademySchoolAdminGuard />, allowed: "Academy content" });

    expect(screen.getByText("Academy content")).toBeInTheDocument();
  });

  it("renders admin content when configured and admin authorized", () => {
    state.isConfigured = true;
    state.initializing = false;
    state.user = { id: "u1" };
    state.isAdmin = true;

    renderGuarded({ guard: <AcademyAdminGuard />, allowed: "Academy content" });

    expect(screen.getByText("Academy content")).toBeInTheDocument();
  });

  it("renders grading content when configured and the grade call succeeds", async () => {
    state.isConfigured = true;
    state.initializing = false;
    state.user = { id: "u1" };

    renderGuarded({ guard: <AcademyGraderGuard />, allowed: "Academy content" });

    expect(await screen.findByText("Academy content")).toBeInTheDocument();
  });
});
