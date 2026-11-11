// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import Resume from "../pages/Resume";

const renderResume = () =>
  render(
    <HelmetProvider>
      <MemoryRouter>
        <Resume />
      </MemoryRouter>
    </HelmetProvider>,
  );

describe("resume page", () => {
  it("renders the supplied profile, project, experience, and education sections", () => {
    renderResume();

    expect(
      screen.getByRole("heading", {
        name: /Abdullahi Oladipupo\s*Musliudeen/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main").textContent).toContain(
      "Full-Stack Developer · React, TypeScript, Python & Django",
    );
    expect(
      screen.getByRole("link", { name: "abdullahimusliudeen@gmail.com" }),
    ).toHaveAttribute("href", "mailto:abdullahimusliudeen@gmail.com");
    expect(
      screen.getByRole("link", { name: /\+234 902 664 2320/ }),
    ).toHaveAttribute("href", "tel:+2349026642320");

    expect(screen.getByText("Profile")).toBeInTheDocument();
    for (const section of [
      "Skills",
      "Projects",
      "Professional Experience",
      "Education",
      "Languages",
      "Interests",
    ]) {
      expect(screen.getByRole("heading", { name: section })).toBeInTheDocument();
    }

    for (const project of [
      "Madrasah LMS",
      "Solace Staff Cooperative",
      "AgroGuard",
      "Conference Ticket Generator",
    ]) {
      expect(screen.getByText(new RegExp(project))).toBeInTheDocument();
    }
    expect(
      screen.getByRole("heading", { name: "Bachelor of Education (B.Ed.)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Arabic Education")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "LinkedIn" }),
    ).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/abdullahi-musliudeen-64435a239/",
    );
  });

  it("provides a print-to-PDF control and contact link", () => {
    renderResume();

    const printButton = screen.getByRole("button", {
      name: "Print / Save as PDF",
    });
    expect(printButton).toHaveStyle({
      backgroundColor: "rgb(255, 255, 255)",
      color: "rgb(15, 23, 42)",
    });
    expect(printButton.closest("header")).toHaveClass("always-dark");
    expect(
      within(screen.getByRole("contentinfo")).getByRole("link", {
        name: "Get in touch",
      }),
    ).toHaveAttribute("href", "/contact");
  });
});
