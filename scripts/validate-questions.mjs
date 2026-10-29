import { readFileSync } from "node:fs";

const questions = JSON.parse(readFileSync(process.argv[2], "utf8"));
const tiers = new Set(["beginner", "developing", "challenge"]);
const errors = [];
const seen = new Set();

for (const q of questions) {
  const id = `week ${q.week} #${q.n}`;
  const key = `${q.week}:${q.n}`;
  if (seen.has(key)) errors.push(`${id}: duplicate number`);
  seen.add(key);
  if (!tiers.has(q.difficulty)) errors.push(`${id}: bad difficulty`);
  if (!Number.isInteger(q.n) || q.n < 100) errors.push(`${id}: number must be an integer >= 100`);
  if (!Array.isArray(q.choices) || q.choices.length !== 4) {
    errors.push(`${id}: need exactly 4 choices`);
  } else {
    if (!q.choices.every((c) => typeof c === "string")) errors.push(`${id}: choices must be strings`);
    if (new Set(q.choices).size !== 4) errors.push(`${id}: duplicate choices`);
    if (q.choices.filter((c) => c === q.correct_answer).length !== 1) errors.push(`${id}: correct_answer must match exactly one choice`);
  }
  if (!q.title || !q.explanation || !q.hints?.length || !q.expected_concepts?.length) errors.push(`${id}: missing title, explanation, hints or expected_concepts`);
  if (q.correct_answer.length > 3 && q.hints?.some((h) => h.toLowerCase().includes(q.correct_answer.toLowerCase()))) errors.push(`${id}: hint contains the answer`);
  if (!q.skill) errors.push(`${id}: missing skill tag`);
}

const byWeek = Object.groupBy(questions, (q) => q.week);
for (const [week, qs] of Object.entries(byWeek)) {
  for (const tier of tiers) {
    const count = qs.filter((q) => q.difficulty === tier).length;
    if (count < 4) errors.push(`week ${week}: only ${count} ${tier}`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`${questions.length} questions OK`);
