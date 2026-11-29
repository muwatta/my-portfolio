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
const visibilityRepair = readFileSync(
  "supabase/migrations/20261470000000_academy_lesson_visibility_repair.sql",
  "utf8",
);
const topicAlignment = readFileSync(
  "supabase/migrations/20261477000000_cpp_lesson_one_topic_alignment.sql",
  "utf8",
);

describe("C++ embedded 24-week curriculum", () => {
  it("defines the 96-lesson core plan and preserves old rows", () => {
    expect(migration).toContain("duration_weeks = 24");
    expect(migration).toContain("lesson.lesson_number > 4");
    expect(migration).toContain("status = 'archived'");
    expect(migration).toContain("must have exactly 96 published lessons");
    expect(migration).toContain("lag(lesson.id)");
    expect((migration.match(/\(\d+,['"]?\d+,/g) ?? []).length).toBeGreaterThanOrEqual(96);
  });

  it("makes all five lessons in each of the 24 weeks available", () => {
    expect(visibilityRepair).toMatch(/lesson_number between 1 and 5/);
    expect(visibilityRepair).toMatch(/week\.week_number between 1 and 24/);
    expect(visibilityRepair).toMatch(
      /published = true,\s+status = 'published',\s+release_at = null/,
    );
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

  it("aligns lesson-one examples and explanations to the current week topics", () => {
    expect(topicAlignment).toContain("topic alignment must cover all 24 weeks");
    expect((topicAlignment.match(/\(\d+, \$\$/g) ?? [])).toHaveLength(24);
    expect(topicAlignment).toContain("Functions give a reusable block of code a name");
    expect(topicAlignment).toContain("An if/else statement selects a path");
    expect(topicAlignment).toContain("A digital output is set HIGH or LOW");
    expect(topicAlignment).toContain("An IoT device connects readings to a network service");
    expect(topicAlignment).toContain("readingValid || distanceCm < 20.0f");
    expect(topicAlignment).toContain("lesson.lesson_number = 1");
    expect(topicAlignment).toContain("lesson.published");
    expect(topicAlignment).toContain("jsonb_build_object(");
    expect(topicAlignment).toContain("notify pgrst, 'reload schema'");
  });
});
