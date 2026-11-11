// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { skillCategories, technicalSkills } from "../data/skills";

vi.mock("../hooks/useInView", () => ({
  useInView: () => [null, true],
}));

import { Skills } from "../features/home/sections/Skills";

describe("home expertise section", () => {
  it("lays out all expertise areas in a responsive card grid", () => {
    const { container } = render(<Skills />);
    const grid = container.querySelector(".grid.auto-rows-fr");

    expect(grid).toHaveClass("sm:grid-cols-2", "xl:grid-cols-3");
    expect(
      screen.getAllByRole("heading", { level: 3 }),
    ).toHaveLength(skillCategories.length + 1);
    for (const category of skillCategories) {
      expect(
        screen.getByRole("heading", { name: category.title }),
      ).toBeInTheDocument();
    }
  });

  it("keeps the core toolkit, descriptions, skills, and project evidence visible", () => {
    render(<Skills />);

    const toolkit = screen.getByRole("heading", { name: "Technical focus" })
      .parentElement.parentElement;
    for (const skill of technicalSkills) {
      expect(within(toolkit).getByText(skill)).toBeInTheDocument();
    }
    for (const category of skillCategories) {
      expect(screen.getByText(category.description)).toBeInTheDocument();
      expect(screen.getByText(category.evidence)).toBeInTheDocument();

      const card = screen.getByRole("heading", { name: category.title }).closest("article");
      for (const skill of category.skills) {
        expect(within(card).getByText(skill)).toBeInTheDocument();
      }
    }
  });
});
