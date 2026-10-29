import { readFileSync, writeFileSync } from "node:fs";

const [, , input, output] = process.argv;
const questions = JSON.parse(readFileSync(input, "utf8"));
const s = (v) => `'${String(v).replaceAll("'", "''")}'`;
const arr = (a) => `array[${a.map(s).join(", ")}]`;

const rows = questions
  .map((q) =>
    `    (${[
      s(q.lesson), q.n, s(q.difficulty), s(q.title), s(q.instructions),
      arr(q.expected_concepts), arr(q.hints), s(q.explanation), "'multiple_choice'",
      `${s(JSON.stringify(q.choices))}::jsonb`, s(q.correct_answer),
    ].join(", ")})`,
  )
  .join(",\n");

writeFileSync(
  output,
  `create unique index if not exists academy_exercises_bank_question_idx
  on public.academy_exercises (lesson_id, practice_question_number)
  where practice_session_id is null;

insert into public.academy_exercises (
  lesson_id, title, instructions, starter_code, difficulty, expected_concepts, hints,
  explanation, question_type, choices, correct_answer, attempt_limit, published, status,
  practice_question_number, practice_session_id
)
select l.id, v.title, v.instructions, '', v.difficulty, v.expected_concepts, v.hints,
  v.explanation, v.question_type, v.choices, v.correct_answer, 3, true, 'published', v.n, null
from public.academy_lessons l
join public.academy_weeks w on w.id = l.week_id
join public.academy_courses c on c.id = w.course_id
join (values
${rows}
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
`,
);
