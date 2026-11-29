import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/20261476000000_python_synthetic_data_practice.sql",
  "utf8",
);
const worker = readFileSync("src/workers/pythonWorker.js", "utf8");

describe("Python data lessons", () => {
  it("uses a real CSV reader with the supported Pandas package", () => {
    expect(migration).toContain("pd.read_csv(StringIO(csv_text))");
    expect(migration).toContain("Load and inspect a small synthetic CSV dataset");
    expect(worker).toContain('"pandas"');
  });

  it("uses privacy-safe synthetic examples and avoids real student records", () => {
    expect(migration).toContain("fictional values");
    expect(migration).toContain("Do not use real student records");
    expect(migration).toContain("Do not use identifiable school records");
    expect(migration).toContain("Never use this example to control real equipment");
  });

  it("aligns the model workflow with the accuracy objective", () => {
    const split = migration.indexOf("train_test_split(");
    const fit = migration.indexOf("model.fit(X_train, y_train)");
    const predict = migration.indexOf("model.predict(X_test)");
    const score = migration.indexOf("accuracy_score(y_test, predictions)");

    expect(migration).toContain("DecisionTreeClassifier");
    expect(migration).toContain("accuracy_score");
    expect(split).toBeGreaterThan(-1);
    expect(fit).toBeGreaterThan(split);
    expect(predict).toBeGreaterThan(fit);
    expect(score).toBeGreaterThan(predict);
  });

  it("replaces the week 10 and 11 placeholder starters with runnable workflows", () => {
    expect(migration).toContain("Change test_size or random_state and rerun");
    expect(migration).toContain(
      "Use the complete example as a starting point",
    );
    expect(migration).toContain("Mean absolute error:");
    expect(migration).not.toContain("features = []");
    expect(migration).not.toContain(
      "Start with a question about this data.",
    );
  });

  it("updates lesson content only and preserves lesson and assessment records", () => {
    expect(migration).toContain("update public.academy_lessons");
    expect(migration).toContain(
      "course.slug = 'python-for-ai-machine-learning'",
    );
    expect(migration).not.toMatch(
      /\b(insert into|delete from)\s+public\.academy_(lessons|lesson_progress|exercises|assignments)\b/i,
    );
    expect(migration).not.toMatch(/set\s+id\s*=/i);
  });
});
