import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const generator = readFileSync(
  "supabase/functions/academy-generate-practice/index.ts",
  "utf8",
);
const practiceMigration = readFileSync(
  "supabase/migrations/20261406000000_academy_practice_bank_session_completion.sql",
  "utf8",
);
const terminalPracticeMigration = readFileSync(
  "supabase/migrations/20261407000000_terminal_lesson_practice_bank.sql",
  "utf8",
);
const cppLessonPracticeMigration = readFileSync(
  "supabase/migrations/20261419000000_cpp_lesson_specific_practice.sql",
  "utf8",
);
const supabaseConfig = readFileSync("supabase/config.toml", "utf8");

describe("prepared practice session generation", () => {
  it("uses prepared questions first and grounds generated practice in the selected lesson", () => {
    expect(generator).toContain('.eq("published", true)');
    expect(generator).toContain('.eq("status", "published")');
    expect(generator).toContain(".is(\"practice_session_id\", null)");
    expect(generator).toContain(
      '["multiple_choice", "true_false", "short_answer"]',
    );
    expect(generator).toContain(
      "if (selectedQuestions.length === QUESTION_COUNT)",
    );
    expect(generator).toContain("if (!providerKey)");
    expect(generator).toContain("if (objectives.length === 0 && !hasLessonContent)");
    expect(generator).toContain("learn_content: lessonContent");
    expect(generator).toContain(
      "Every question and its correct answer must be directly supported by the selected lesson's objectives or Learn content.",
    );
    expect(generator).toContain("Use no other source.");
    expect(generator).not.toContain("academy_materials");
    expect(generator).not.toContain("input_file");
  });

  it("builds a fixed mixed-difficulty practice set grounded in the lesson", () => {
    expect(generator).toContain('const PRACTICE_DIFFICULTIES = ["easy", "intermediate", "hard"]');
    expect(generator).toContain("difficultyMatches(question.difficulty, difficulty)");
    expect(generator).toContain('const PRACTICE_DIFFICULTY_MIX: PracticeDifficulty[] = [');
    expect(generator).toContain(
      '"Create exactly five distinct questions in this order: two easy questions that check recognition or explanation, two intermediate questions that apply a taught idea to a familiar example, and one hard question requiring careful reasoning. Do not include a difficulty field in the output."',
    );
    expect(generator).toContain("difficulty: PRACTICE_DIFFICULTY_MIX[index]");
    expect(generator).not.toMatch(
      /required:\s*\[[\s\S]{0,120}"difficulty"/,
    );
    expect(generator).toContain("generationResponse.text()");
    expect(generator).toContain("providerError.code");
    expect(generator).toContain("questionsMatchDifficultyMix(racedQuestions.data)");
    expect(generator).toContain("selectMixedQuestionSet(eligibleQuestions)");
    expect(generator).toContain("difficulty: STORED_DIFFICULTY[question.difficulty]");
    expect(generator).toContain(
      "Never introduce concepts, vocabulary, syntax, tools, or multi-step reasoning that are not explicitly taught in this lesson.",
    );
    expect(generator).toContain(
      "If only one idea is taught, make the question a deeper application of that idea instead of introducing anything new.",
    );
  });

  it("creates sessions with the function's own authenticated user check", () => {
    expect(supabaseConfig).toMatch(
      /\[functions\.academy-generate-practice\]\s+verify_jwt = false/,
    );
    expect(generator).toContain('request.method === "OPTIONS"');
    expect(generator).toContain('"Access-Control-Allow-Methods": "POST, OPTIONS"');
    expect(generator).toContain("userClient.auth.getUser()");
  });

  it("completes sessions based on their actual question count, not a fixed five", () => {
    expect(practiceMigration).toContain("if question_count = 0 then");
    expect(practiceMigration).not.toContain("question_count <> 5");
    expect(practiceMigration).toContain("and not exists (");
    expect(practiceMigration).toContain("attempt.passed > 0");
  });

  it("provides scored practice for every published Terminal lesson", () => {
    expect(terminalPracticeMigration).toContain(
      "course.slug = 'terminal-and-command-line'",
    );
    expect(terminalPracticeMigration).toContain("join question_bank question");
    expect(terminalPracticeMigration).toContain(
      "question.week_number = lesson.week_number",
    );
    expect(terminalPracticeMigration).toContain(
      "required_for_completion",
    );
    expect(terminalPracticeMigration).toContain(
      "fewer than three scored questions",
    );
    expect(terminalPracticeMigration).toContain("'grep error notes.txt'");
    expect(terminalPracticeMigration).toContain("'history'");
  });

  it("stops copying the same weekly C++ questions across every lesson", () => {
    expect(cppLessonPracticeMigration).toContain(
      "course.slug = 'cpp-embedded-robotics'",
    );
    expect(cppLessonPracticeMigration).toContain("weeks.week_number > 1");
    expect(cppLessonPracticeMigration).toContain("lesson.lesson_number <> 2");
    expect(cppLessonPracticeMigration).toMatch(/status = 'archived'/);
    expect(cppLessonPracticeMigration).toMatch(
      /required_for_completion = false/,
    );
    expect(cppLessonPracticeMigration).toContain(
      "lesson-grounded practice generator",
    );
    expect(cppLessonPracticeMigration).toContain(
      "exercise.practice_session_id is null",
    );
  });
});
