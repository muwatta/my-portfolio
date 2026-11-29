import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const MIGRATIONS = "supabase/migrations";
const files = readdirSync(MIGRATIONS).filter((name) => name.endsWith(".sql")).sort();
const integrityVerificationMigrations = new Map([
  [
    "20261466000000_python_lesson_content_health.sql",
    ["Python course must have twelve published weeks"],
  ],
  [
    "20261467000000_cpp_embedded_24_week_curriculum.sql",
    ["C++ embedded course must have exactly 96 published lessons"],
  ],
  [
    "20261473000000_repair_python_cpp_lesson_content.sql",
    [
      "Python lessons 1-11 were not fully restored",
      "Python lesson-one objective checks were not fully restored",
      "Python capstone quiz wording remains in lesson-one checks",
      "Python objective questions must have four choices including the correct answer",
      "C++ lesson-one content was not fully restored",
    ],
  ],
  [
    "20261477000000_cpp_lesson_one_topic_alignment.sql",
    ["C++ lesson-one topic alignment must cover all 24 weeks"],
  ],
]);

/**
 * Strips comments and dollar-quoted *function* bodies, so a `raise exception`
 * inside a function definition is not mistaken for a top level one. Postgres
 * functions are allowed to raise; a migration is not.
 *
 * Only function bodies are stripped. A bare `do $$ ... $$` block is left intact
 * on purpose, because that is exactly the shape that wedges db push, and
 * stripping every dollar-quoted block would hide it.
 */
function topLevel(sql) {
  return (
    sql
      .replace(/--.*$/gm, "")
      .replace(/create\s+(or\s+replace\s+)?function[\s\S]*?\$\$[\s\S]*?\$\$/gi, "")
      // An anonymous do block, minus its own body, is still top level.
      .replace(/\bdo\s+\$\$/gi, "do ")
  );
}

describe("migrations cannot wedge db push", () => {
  // This project had accumulated a dozen reconciliation migrations because a
  // probe that ended in raise exception aborted its own migration. The row was
  // never written to schema_migrations, so every later push retried the same
  // failing migration and pipelines stopped being able to apply anything.
  const offenders = files.filter(
    (name) =>
      name !== "20261337000000_academy_week_one_assignments.sql" &&
      !integrityVerificationMigrations.has(name) &&
      /raise\s+exception/i.test(
        topLevel(readFileSync(`${MIGRATIONS}/${name}`, "utf8")),
      ),
  );

  it("has no top-level exception outside approved data integrity verifications", () => {
    expect(offenders).toEqual([]);
  });

  it("keeps explicit postcondition checks in the curriculum repair migrations", () => {
    for (const [name, requiredChecks] of integrityVerificationMigrations) {
      const sql = readFileSync(`${MIGRATIONS}/${name}`, "utf8");
      expect(sql, `${name} should use a bounded verification block`).toMatch(
        /^\s*do\s*\$\$/m,
      );
      for (const check of requiredChecks) {
        expect(sql, `${name} should retain its ${check} check`).toContain(check);
      }
    }
  });

  it("has a reconciliation entry for every former probe", () => {
    // Only files that are actually a throwaway probe need the note. A real
    // migration can legitimately be called something like remove_probe_data,
    // because it really does delete probe rows, and demanding a reconciliation
    // entry of it would be wrong.
    for (const name of files.filter((n) => /probe|verify|reconcil/i.test(n))) {
      const sql = readFileSync(`${MIGRATIONS}/${name}`, "utf8");
      const isThrowawayProbe = /^\s*do\s*\$\$/m.test(
        sql.replace(/--.*$/gm, ""),
      );
      if (!isThrowawayProbe) continue;
      expect(sql, `${name} should be a recorded no-op`).toMatch(
        /Reconciliation entry|Read only/i,
      );
    }
  });
});

describe("every migration is non destructive by default", () => {
  it("never drops a table or a column", () => {
    const offenders = files.filter((name) =>
      /^\s*drop\s+(table|column)\b/im.test(
        readFileSync(`${MIGRATIONS}/${name}`, "utf8").replace(/--.*$/gm, ""),
      ),
    );
    expect(offenders).toEqual([]);
  });
});
