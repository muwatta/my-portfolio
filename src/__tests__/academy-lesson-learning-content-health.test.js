import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/20261472000000_academy_lesson_learning_content_health.sql",
  "utf8",
);
const integrityMigration = readFileSync(
  "supabase/migrations/20261469000000_academy_curriculum_integrity.sql",
  "utf8",
);

describe("published lesson learning-content backfill", () => {
  it("fills missing learner guidance for every published lesson", () => {
    expect(migration).toMatch(/lesson\.published\s+and lesson\.status = 'published'/);
    expect(migration).not.toMatch(/course\.slug in/);
    for (const field of [
      "goal",
      "explanation",
      "examples",
      "activities",
      "hints",
      "reflection",
      "verification",
    ]) {
      expect(migration).toContain(`'${field}'`);
    }
    expect(migration).toMatch(/Practise the lesson objective/);
  });

  it("preserves authored content and guards legacy JSON values by type", () => {
    expect(migration).toContain(
      "when jsonb_typeof(lesson.content) = 'object' then lesson.content",
    );
    expect(migration).toMatch(
      /when jsonb_typeof\(lesson\.content -> 'paragraphs'\) = 'array' then/,
    );
    expect(migration).toMatch(
      /when jsonb_typeof\(lesson\.content -> 'examples'\) = 'array' then\s+case\s+when jsonb_array_length/,
    );
    expect(migration).toMatch(/nullif\(btrim\(lesson\.content ->> 'goal'\), ''\)/);
  });

  it("allows the later backfill to repair empty JSONB lesson content", () => {
    expect(integrityMigration).not.toMatch(
      /btrim\(coalesce\(lesson\.content,\s*''\)\)/,
    );
    expect(integrityMigration).toContain(
      "Learning-content backfill runs later; do not reject empty JSONB here.",
    );
  });
});
