import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/20261473000000_repair_python_cpp_lesson_content.sql",
  "utf8",
);

describe("Python and C++ lesson-one content repair", () => {
  it("restores Python lesson metadata and topic-specific practice for weeks 1-11", () => {
    expect(migration).toContain("'Session 1: What Is Programming? Your First Lines of Python'");
    expect(migration).toContain("'Making Decisions with Python'");
    expect(migration).toContain("'Your Own AI/ML Project'");
    expect(migration).toContain("and lesson.lesson_number = 1;");
    expect(migration).toContain("and course.slug = 'python-for-ai-machine-learning'");
    expect(migration).toContain("and week.week_number between 1 and 11");
    expect(migration).toContain("update public.academy_exercises exercise");
    expect(migration).toContain("Lesson objective check");
    expect(migration).toContain("<> 33 then");
  });

  it("rebuilds contextual C++ lesson content without leaving Python capstone material", () => {
    expect(migration).toContain("and course.slug = 'cpp-embedded-robotics'");
    expect(migration).toContain("and week.week_number between 1 and 24");
    expect(migration).toContain("'Variables are named boxes that hold values.");
    expect(migration).toContain("'An Arduino program has two compulsory functions:");
    expect(migration).toContain("'examples',");
    expect(migration).toContain("'activities',");
    expect(migration).toContain("<> 24 then");
    expect(migration).toContain("raise exception 'C++ lesson-one content was not fully restored.'");
  });
});
