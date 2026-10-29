create unique index if not exists academy_exercises_bank_question_idx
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
    ('week-11-your-own-project', 1101, 'beginner', 'Starting a project', 'What should a good data project start with?', array['problem definition'], array['You need to know what success looks like.'], 'A clear question and a measurable goal keep the project focused and let you judge success.', 'multiple_choice', '["a clear question with a measurable goal","a finished chart","a trained model","a long list of columns"]'::jsonb, 'a clear question with a measurable goal'),
    ('week-11-your-own-project', 1102, 'beginner', 'Why record cleaning steps', 'Why should you write down your data-cleaning steps?', array['data preparation'], array['Another person should be able to repeat it.'], 'Documented cleaning steps let someone else, or future you, repeat the same analysis.', 'multiple_choice', '["so the work can be reproduced","to make the file bigger","to hide missing values","to avoid testing the model"]'::jsonb, 'so the work can be reproduced'),
    ('week-11-your-own-project', 1103, 'beginner', 'Before training', 'What should you check before training a model?', array['data preparation'], array['Bad rows lead to bad results.'], 'Missing or broken values can spoil training, so inspect the data first.', 'multiple_choice', '["check the data for missing values","delete the test set","hide the target column","choose a title for the report"]'::jsonb, 'check the data for missing values'),
    ('week-11-your-own-project', 1104, 'beginner', 'Reporting honestly', 'How should you present a model''s result?', array['presentation'], array['Mention what the model cannot do.'], 'An honest report includes what worked and where the evidence is limited.', 'multiple_choice', '["report both successes and limitations","report only the best score","leave out the test results","claim it works everywhere"]'::jsonb, 'report both successes and limitations'),
    ('week-11-your-own-project', 1105, 'developing', 'Removing missing values', 'What does this print?

rows = [1, 2, None, 4]
clean = [r for r in rows if r is not None]
print(len(clean))', array['data preparation'], array['One value is removed.'], 'The None value is filtered out, leaving three values.', 'multiple_choice', '["3","4","1","0"]'::jsonb, '3'),
    ('week-11-your-own-project', 1106, 'developing', 'Rounding a mean', 'What does this print?

values = [10, 12, 14]
mean = sum(values) / len(values)
print(round(mean, 1))', array['data preparation'], array['Add the values, divide by three, then round.'], 'The total is 36 and there are three values, so the mean is 12.0.', 'multiple_choice', '["12.0","36","3","12"]'::jsonb, '12.0'),
    ('week-11-your-own-project', 1107, 'developing', 'A measurable goal', 'Which goal is clear and measurable?', array['problem definition'], array['It names a number and a time frame.'], 'It states a specific amount and a period, so progress can be measured.', 'multiple_choice', '["raise attendance by 5% in one term","make things better","use a model","be good at data"]'::jsonb, 'raise attendance by 5% in one term'),
    ('week-11-your-own-project', 1108, 'developing', 'A missing column error', 'Your code fails with a KeyError on a column. What is the best first step?', array['debugging'], array['Print the list of column names.'], 'A KeyError usually means the column name is misspelled or the data differs from what you expect.', 'multiple_choice', '["check the column names in the data","change the model","delete the test set","round the accuracy"]'::jsonb, 'check the column names in the data'),
    ('week-11-your-own-project', 1109, 'challenge', 'Keeping the best score', 'What does this print?

scores = [0.5, 0.9, 0.7]
best = max(scores)
print(round(best, 1))', array['data preparation'], array['Pick the largest value, then round.'], 'The largest score is 0.9, which stays 0.9 when rounded.', 'multiple_choice', '["0.9","0.7","2.1","0.5"]'::jsonb, '0.9'),
    ('week-11-your-own-project', 1110, 'challenge', 'The training share', 'What does this print?

train = [1, 2, 3, 4, 5, 6]
test = [7, 8]
print(round(len(train) / (len(train) + len(test)), 2))', array['testing'], array['This is the training share.'], 'Six of eight rows are for training, so 6 / 8 is 0.75.', 'multiple_choice', '["0.75","0.25","6","8"]'::jsonb, '0.75'),
    ('week-11-your-own-project', 1111, 'challenge', 'Changing the test set', 'You keep changing the test set until the score looks good. Why is that a problem?', array['testing'], array['Choosing after seeing results biases the estimate.'], 'Selecting a test set after seeing scores biases the estimate, so it no longer reflects unseen data.', 'multiple_choice', '["the test result is no longer honest","the model becomes slower","the data gets larger","the features disappear"]'::jsonb, 'the test result is no longer honest'),
    ('week-11-your-own-project', 1112, 'challenge', 'Percentage improvement', 'What does this print?

before = 60
after = 75
print(round((after - before) / before * 100, 1))', array['presentation'], array['Divide the change by the starting value.'], 'The change is 15, and 15 / 60 is 0.25, which is 25.0 percent.', 'multiple_choice', '["25.0","15.0","125.0","1.25"]'::jsonb, '25.0')
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
