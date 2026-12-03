import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/20261478000000_repair_python_repeated_weekly_lessons.sql",
  "utf8",
);

describe("Python weekly lesson repair migration", () => {
  it("restores course-specific content for lessons 2 through 8 in weeks 1 through 11", () => {
    for (const topic of [
      "Variables and Output",
      "Decisions and Conditions",
      "Loops and Lists",
      "Functions and Dictionaries",
      "Files and Errors",
      "Pandas Tables",
      "Charts and Patterns",
      "Features and Targets",
      "Training a First Model",
      "Experiments and Evaluation",
      "Independent Project Planning",
    ]) {
      expect(migration).toContain(topic);
    }

    expect(migration).toContain("lesson.lesson_number between 2 and 8");
    expect(migration).toContain("week.week_number between 1 and 11");
    expect(migration).toContain("course.slug = 'python-for-ai-machine-learning'");
    expect(migration).toContain("'starter_code'");
    expect(migration).toContain("'activities'");
    expect(migration).toContain("'challenge'");
    expect(migration).toContain("'reflection'");
  });

  it("updates lesson rows in place without touching progress or assessment records", () => {
    expect(migration).toMatch(/update public\.academy_lessons lesson/i);
    expect(migration).not.toMatch(/\b(delete|insert)\s+into\s+public\.academy_lessons\b/i);
    expect(migration).not.toMatch(/academy_lesson_progress|academy_exercises|academy_assignments|academy_submissions/i);
    expect(migration).not.toMatch(/set\s+id\s*=/i);
    expect(migration).not.toMatch(/published\s*=/i);
  });
});
