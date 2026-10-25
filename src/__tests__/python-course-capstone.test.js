import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/20261445000000_python_ai_ml_capstone_week.sql",
  "utf8",
);
const practiceExpansion = readFileSync(
  "supabase/migrations/20261446000000_python_lesson_practice_expansion.sql",
  "utf8",
);
const practiceCompletionGuard = readFileSync(
  "supabase/migrations/20261447000000_python_generated_practice_completion_guard.sql",
  "utf8",
);
const seed = readFileSync("supabase/seed.sql", "utf8");
const adminDashboard = readFileSync(
  "src/pages/AcademyAdminDashboard.jsx",
  "utf8",
);
const progressPage = readFileSync("src/pages/AcademyProgress.jsx", "utf8");

describe("Python AI/ML twelve-week curriculum", () => {
  it("updates the course duration and seeds the capstone week", () => {
    expect(migration).toMatch(/set duration_weeks = 12/);
    expect(migration).toContain("'Capstone: Data to Decision'");
    expect(seed).toMatch(/'A 12-week practical path[\s\S]*?\n\s+12,/);
    expect(seed).toContain("(12, 'Capstone: Data to Decision')");
    expect(adminDashboard).toContain('subtitle: "Python · 12 weeks"');
    expect(progressPage).toContain("activeCourse?.duration_weeks ?? 12");
  });

  it("provides eight published capstone lessons with a complete project workflow", () => {
    for (const lesson of [
      "capstone-ask-a-useful-question",
      "capstone-build-a-trustworthy-table",
      "capstone-clean-and-summarize",
      "capstone-analyze-and-visualize",
      "capstone-train-an-honest-baseline",
      "capstone-lab-full-pipeline",
      "capstone-bug-hunt-leakage",
      "capstone-present-a-responsible-data-story",
    ]) {
      expect(migration).toContain(lesson);
    }
    expect(migration).toContain(
      "question → inspect → clean → explore → split → fit on training rows",
    );
    expect(migration).toContain("synthetic classroom-energy data");
    expect(migration).toContain("all twelve weeks");
  });

  it("adds scored practice and a manually gradable project rubric", () => {
    expect(migration).toContain(
      "Every published Python lesson in the twelve-week course",
    );
    expect(migration).toContain("required_for_completion");
    expect(migration).toContain("Week 12: responsible data-to-decision capstone");
    expect(migration).toContain("'Correct feature, target, split, and training workflow', 'max', 25");
    expect(migration).toContain("'Clear findings, limitations, and responsible next step', 'max', 10");
    expect(migration).toContain("Do not include real student names");
  });

  it("requires six lesson-linked, prepared questions throughout the course", () => {
    expect(practiceExpansion).toContain(
      "array_prepend(\n      context.primary_objective",
    );
    expect(practiceExpansion).toContain(
      "array_prepend(\n      context.lesson_goal",
    );
    expect(practiceExpansion).toContain("context.another_lesson_goal");
    expect(practiceExpansion).toContain(
      "Every published Python lesson must have six scored practice questions.",
    );
    expect(practiceExpansion).toContain("required_for_completion");
    expect(practiceExpansion).toContain("on conflict (lesson_id, kind, ref_id)");
  });

  it("lets a passed generated Python session satisfy practice completion", () => {
    expect(practiceCompletionGuard).toContain(
      "'python-for-ai-machine-learning'",
    );
    expect(practiceCompletionGuard).toContain(
      "practice_session.completed_at is not null",
    );
    expect(practiceCompletionGuard).toContain(
      "activity.kind = 'assignment'",
    );
    expect(practiceCompletionGuard).toContain(
      "submission.assignment_id = activity.ref_id",
    );
  });
});
