import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/20261470000000_academy_lesson_visibility_repair.sql",
  "utf8",
);

describe("published Academy lesson visibility repair", () => {
  it("restores the four intended week 3 lessons as published and released", () => {
    expect(migration).toContain("'cpp-embedded-robotics'");
    expect(migration).toMatch(/week\.week_number = 3/);
    const weekThreeCurriculum = migration.slice(
      migration.indexOf("with week_three_lessons"),
      migration.indexOf("insert into public.academy_lessons"),
    );
    expect(
      [...weekThreeCurriculum.matchAll(/^[ \t]+([1-4]),[ \t]*\r?$/gm)].map(
        (match) => Number(match[1]),
      ),
    ).toEqual([1, 2, 3, 4]);
    for (const title of [
      "Arithmetic operators",
      "Comparison operators",
      "Logical operators",
      "Assignment operators and expressions",
    ]) {
      expect(migration).toContain(title);
    }
    expect(migration).toMatch(
      /published,\s*status,\s*sort_order[\s\S]*?true,\s*'published',\s*lesson\.lesson_number/,
    );
    expect(migration).toMatch(
      /set published = true,\s*status = 'published',\s*release_at = null/,
    );
  });

  it("repairs all C++ weeks and only released Python lessons", () => {
    expect(migration).toMatch(
      /course\.slug = 'cpp-embedded-robotics'[\s\S]*?week\.week_number between 1 and 24[\s\S]*?lesson\.lesson_number between 1 and 4/,
    );
    expect(migration).toMatch(
      /course\.slug = 'python-for-ai-machine-learning'[\s\S]*?week\.week_number between 1 and 12[\s\S]*?and lesson\.published/,
    );
    expect(migration).toMatch(/set status = 'published',\s*release_at = null/);
    const cppRepair = migration.slice(
      migration.indexOf("-- Every lesson in the 24-week C++ curriculum"),
      migration.indexOf("-- Python's published flag"),
    );
    const pythonRepair = migration.slice(
      migration.indexOf("-- Python's published flag"),
      migration.indexOf("with ordered_lessons"),
    );
    expect(cppRepair).toContain("lesson.lesson_number between 1 and 4");
    expect(cppRepair).not.toContain("python-for-ai-machine-learning");
    expect(pythonRepair).toContain("and lesson.published");
    expect(pythonRepair).not.toContain("set published = true");
  });

  it("preserves existing lesson content and rebuilds the published prerequisite order", () => {
    expect(migration).toMatch(/on conflict \(week_id, lesson_number\) do update/);
    expect(migration).not.toMatch(/set title = excluded\.title/);
    expect(migration).toMatch(/lag\(lesson\.id\)/);
    expect(migration).toMatch(/lesson\.sort_order, lesson\.lesson_number/);
  });
});
