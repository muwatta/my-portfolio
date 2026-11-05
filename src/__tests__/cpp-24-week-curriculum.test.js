import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/20261467000000_cpp_embedded_24_week_curriculum.sql",
  "utf8",
);
const lessonContent = readFileSync(
  "src/components/academy/LessonContent.jsx",
  "utf8",
);

describe("C++ embedded 24-week curriculum", () => {
  it("defines the four-lessons-per-week shape and preserves old rows", () => {
    expect(migration).toContain("duration_weeks = 24");
    expect(migration).toContain("lesson.lesson_number > 4");
    expect(migration).toContain("status = 'archived'");
    expect(migration).toContain("must have exactly 96 published lessons");
    expect(migration).toContain("lag(lesson.id)");
    expect((migration.match(/\(\d+,['"]?\d+,/g) ?? []).length).toBeGreaterThanOrEqual(96);
  });

  it("provides hardware-practical lesson metadata", () => {
    expect(migration).toContain("'components'");
    expect(migration).toContain("'wiring'");
    expect(migration).toContain("'safety'");
    expect(migration).toContain("'practical_exercise'");
    expect(migration).toContain("'verification'");
    expect(lessonContent).toContain("Component checklist");
    expect(lessonContent).toContain("Wiring and setup");
    expect(lessonContent).toContain("Safety first");
    expect(lessonContent).toContain("Practical verification");
  });
});
