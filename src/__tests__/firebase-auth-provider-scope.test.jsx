// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const providerCalls = vi.hoisted(() => ({ count: 0 }));

vi.mock("../context/AuthContext", () => ({
  AuthProvider: ({ children }) => {
    providerCalls.count += 1;
    return <div data-testid="firebase-auth-provider">{children}</div>;
  },
}));

vi.mock("../pages/PublicCourses", () => ({
  default: () => <div>Public courses mock</div>,
}));

vi.mock("../pages/CourseDetail", () => ({
  default: () => <div>Course detail mock</div>,
}));

vi.mock("../pages/Admin", () => ({
  default: () => <div>Admin mock</div>,
}));

import App from "../App";

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

beforeEach(() => {
  providerCalls.count = 0;
});

describe("Firebase auth provider route scope", () => {
  it.each(["/courses", "/courses/"])(
    "%s renders without loading Firebase auth",
    async (path) => {
      renderAt(path);

      expect(await screen.findByText("Public courses mock")).toBeInTheDocument();
      expect(providerCalls.count).toBe(0);
    },
  );

  it("loads Firebase auth for course enrollment details", async () => {
    renderAt("/courses/sample-course");

    expect(await screen.findByText("Course detail mock")).toBeInTheDocument();
    expect(
      await screen.findByTestId("firebase-auth-provider"),
    ).toBeInTheDocument();
    expect(providerCalls.count).toBeGreaterThan(0);
  });

  it("keeps Firebase auth available to admin routes", async () => {
    renderAt("/admin");

    expect(await screen.findByText("Admin mock")).toBeInTheDocument();
    expect(
      await screen.findByTestId("firebase-auth-provider"),
    ).toBeInTheDocument();
  });
});
