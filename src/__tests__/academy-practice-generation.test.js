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
const cppManualPracticeMigration = readFileSync(
  "supabase/migrations/20261438000000_cpp_manual_lesson_practice_bank.sql",
  "utf8",
);
const unitConversionPracticeMigration = readFileSync(
  "supabase/migrations/20261439000000_cpp_unit_conversion_practice_bank.sql",
  "utf8",
);
const cppManualQuestions = JSON.parse(
  cppManualPracticeMigration.match(/\$questions\$([\s\S]*?)\$questions\$/)?.[1] ??
    "null",
);
const supabaseConfig = readFileSync("supabase/config.toml", "utf8");

describe("prepared practice session generation", () => {
  it("uses only teacher-prepared questions and has no AI provider dependency", () => {
    expect(generator).toContain('.eq("published", true)');
    expect(generator).toContain('.eq("status", "published")');
    expect(generator).toContain('.is("practice_session_id", null)');
    expect(generator).toContain('["multiple_choice", "true_false", "short_answer"]');
    expect(generator).toMatch(
      /selectMixedQuestionSet\(\s*unseenQuestions,\s*MAX_QUESTION_COUNT - existingQuestionCount/,
    );
    expect(generator).toContain("No teacher-prepared practice questions are available");
    expect(generator).not.toContain("AI_PROVIDER_API_KEY");
    expect(generator).not.toContain("api.openai.com");
    expect(generator).not.toContain("academy_materials");
    expect(generator).not.toContain("input_file");
  });

  it("accepts available question counts without requiring a fixed difficulty mix", () => {
    expect(generator).toContain("const MAX_QUESTION_COUNT = 5");
    expect(generator).toContain(
      "existingQuestions.data.length > MAX_QUESTION_COUNT",
    );
    expect(generator).toContain("const candidates = questions.slice()");
    expect(generator).not.toContain("PRACTICE_DIFFICULTY_MIX");
    expect(generator).not.toContain("generationResponse");
    expect(generator).not.toContain("validateQuestions");
  });

  it("randomizes five unseen questions and excludes previously served questions", () => {
    expect(generator).toContain("const sessionPageSize = 500");
    expect(generator).toContain('.eq("student_id", authResult.user.id)');
    expect(generator).toContain('.eq("lesson_id", input.lesson_id)');
    expect(generator).toContain("usedQuestionKeys.add(questionIdentity(question))");
    expect(generator).toContain("!usedQuestionKeys.has(questionIdentity(question))");
    expect(generator).toContain("You have practised all available questions for this lesson.");
    expect(generator).toContain("for (let index = selected.length - 1; index > 0; index -= 1)");
    expect(generator).toContain("MAX_QUESTION_COUNT - existingQuestionCount");
    expect(generator).toContain("existingQuestionCount + index + 1");
    expect(generator).toContain("existingQuestionKeys.add(questionIdentity(question))");
  });

  it("restores a saved partial session when its lesson has no more unseen questions", () => {
    expect(generator).toMatch(
      /if \(selectedQuestions\.length === 0\) \{\s+if \(existingQuestionCount > 0\) \{\s+const savedSession = await readSessionQuestions\(/,
    );
    expect(generator).toMatch(
      /session_id: input\.session_id,\s+questions: savedSession\.data/,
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

  it("provides distinct prepared questions for every published C++ lesson", () => {
    expect(cppManualQuestions).toHaveLength(130);
    expect(cppManualPracticeMigration).toContain(
      "course.slug = 'cpp-embedded-robotics'",
    );
    expect(cppManualPracticeMigration).toContain("lesson.published");
    expect(cppManualPracticeMigration).toContain("lesson.status = 'published'");
    expect(cppManualPracticeMigration).toContain("exercise.practice_session_id is null");

    const lessonSlots = new Set();
    const seededLessonSlots = new Set();
    for (let week = 1; week <= 24; week += 1) {
      for (let lesson = 1; lesson <= 5; lesson += 1) {
        lessonSlots.add(`${week}:${lesson}`);
      }
    }
    const titles = new Set();
    for (const question of cppManualQuestions) {
      seededLessonSlots.add(`${question.week_number}:${question.lesson_number}`);
      titles.add(
        `${question.week_number}:${question.lesson_number}:${question.title}`,
      );
      expect(question.instructions.trim()).not.toBe("");
      expect(question.explanation.trim()).not.toBe("");
      expect(question.choices).toHaveLength(4);
      expect(question.choices).toContain(question.correct_answer);
    }
    expect(lessonSlots).toHaveLength(120);
    expect(seededLessonSlots).toEqual(lessonSlots);
    expect(titles).toHaveLength(130);
    expect(cppManualPracticeMigration).toContain("required_for_completion");
  });

  it("provides a randomized five-session bank for the affected unit-conversion lesson", () => {
    const questions = JSON.parse(
      unitConversionPracticeMigration.match(/\$questions\$([\s\S]*?)\$questions\$/)?.[1] ??
        "null",
    );
    expect(questions).toHaveLength(25);
    expect(unitConversionPracticeMigration).toContain("lesson.title = 'Drill: Unit Conversion'");
    expect(unitConversionPracticeMigration).toContain(
      "Week 2 · Lesson 4 · Include the threshold",
    );

    const titles = new Set(questions.map((question) => question.title));
    expect(titles).toHaveLength(25);
    for (const question of questions) {
      expect(question.instructions.trim()).not.toBe("");
      expect(question.explanation.trim()).not.toBe("");
      expect(question.choices).toHaveLength(4);
      expect(question.choices).toContain(question.correct_answer);
    }
  });
});
