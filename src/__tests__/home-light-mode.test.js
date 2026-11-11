// @vitest-environment node

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const hero = readFileSync("src/features/home/sections/Hero.jsx", "utf8");
const sectionHeader = readFileSync("src/components/ui/SectionHeader.jsx", "utf8");

describe("home page light-mode readability", () => {
  it("uses a dark light-mode color for the hero headline", () => {
    expect(hero).toMatch(
      /className="block text-slate-900 dark:text-white">\s*Build useful systems\./,
    );
  });

  it("preserves readable labels on the dark hero stats card", () => {
    expect(hero).toMatch(
      /className="always-dark mx-auto mt-7 grid max-w-lg grid-cols-3/,
    );
  });

  it("uses a stronger gradient for section headings in light mode", () => {
    expect(sectionHeader).toMatch(
      /from-blue-700 to-cyan-700 dark:from-blue-400 dark:to-cyan-400/,
    );
  });
});
