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
    ('week-10-build-with-less-help', 1001, 'beginner', 'Choosing useful features', 'Which kind of information makes a good feature?', array['features'], array['Do not use the answer itself.'], 'A feature must be known before you predict, so it cannot be the outcome or anything recorded after it.', 'multiple_choice', '["information available before the outcome","the outcome itself","data collected after the result","the teacher''s final comment"]'::jsonb, 'information available before the outcome'),
    ('week-10-build-with-less-help', 1002, 'beginner', 'Naming the target', 'When you build a model, what is the target?', array['target'], array['It is the outcome.'], 'The target is the outcome the model is trained to predict.', 'multiple_choice', '["the column you are predicting","the first feature you choose","the number of rows","the chart you draw"]'::jsonb, 'the column you are predicting'),
    ('week-10-build-with-less-help', 1003, 'beginner', 'A fair comparison', 'Why compare two models on the same test set?', array['evaluation'], array['Use the same rows for both.'], 'Using the same test rows means any difference comes from the models, not the data.', 'multiple_choice', '["to make the comparison fair","to save memory","to train faster","to avoid using a baseline"]'::jsonb, 'to make the comparison fair'),
    ('week-10-build-with-less-help', 1004, 'beginner', 'What a metric does', 'What does an evaluation metric do?', array['evaluation'], array['It turns many predictions into one number.'], 'A metric turns the many individual predictions into one number that describes performance.', 'multiple_choice', '["it summarizes how well predictions match","it trains the model","it cleans the data","it chooses the features for you"]'::jsonb, 'it summarizes how well predictions match'),
    ('week-10-build-with-less-help', 1005, 'developing', 'Averaging scores', 'What does this print?

scores = [60, 70, 80]
print(sum(scores) / len(scores))', array['evaluation'], array['Divide the total by the count.'], 'The total is 210 and there are three scores, so 210 / 3 is 70.0.', 'multiple_choice', '["70.0","210","3","70"]'::jsonb, '70.0'),
    ('week-10-build-with-less-help', 1006, 'developing', 'Rounding accuracy', 'What does this print?

correct = 7
total = 10
print(round(correct / total, 2))', array['evaluation'], array['Divide, then round to two places.'], '7 / 10 is 0.7, which stays 0.7 when rounded to two places.', 'multiple_choice', '["0.7","0.07","7.0","70"]'::jsonb, '0.7'),
    ('week-10-build-with-less-help', 1007, 'developing', 'A fair experiment', 'Which change makes a fair experiment?', array['experimentation'], array['A fair test changes one factor.'], 'Changing only one factor lets you see what caused any difference in the result.', 'multiple_choice', '["change one thing and keep the rest the same","change everything at once","use a new test set each time","remove the baseline"]'::jsonb, 'change one thing and keep the rest the same'),
    ('week-10-build-with-less-help', 1008, 'developing', 'Improvement over baseline', 'What does this print?

baseline = 0.5
model = 0.65
print(round(model - baseline, 2))', array['evaluation'], array['Subtract the baseline from the model score.'], '0.65 minus 0.5 is 0.15, so the model improves on the baseline by 0.15.', 'multiple_choice', '["0.15","0.5","1.15","0.1"]'::jsonb, '0.15'),
    ('week-10-build-with-less-help', 1009, 'challenge', 'Computing accuracy', 'What does this print?

y_true = [1, 0, 1, 1, 0]
y_pred = [1, 0, 0, 1, 1]
correct = sum(a == b for a, b in zip(y_true, y_pred))
print(round(correct / len(y_true), 2))', array['evaluation'], array['Count the matches first, then divide.'], 'Three of the five predictions match, and 3 / 5 is 0.6.', 'multiple_choice', '["0.6","0.4","3","0.5"]'::jsonb, '0.6'),
    ('week-10-build-with-less-help', 1010, 'challenge', 'A feature from the future', 'You add a feature that is only recorded after the outcome. What is the risk?', array['features', 'evaluation'], array['The feature is only known after the result.'], 'A value recorded after the outcome can leak the answer, so the model''s score looks better than it really is.', 'multiple_choice', '["the model learns from the answer","the model trains too slowly","the data becomes smaller","accuracy always drops to zero"]'::jsonb, 'the model learns from the answer'),
    ('week-10-build-with-less-help', 1011, 'challenge', 'Comparing two errors', 'What does this print?

train_error = 0.02
test_error = 0.30
print(test_error > train_error * 5)', array['evaluation'], array['Compare the two error values.'], 'train_error * 5 is 0.10, and 0.30 is greater than 0.10, so the result is True.', 'multiple_choice', '["True","False","0.3","Error"]'::jsonb, 'True'),
    ('week-10-build-with-less-help', 1012, 'challenge', 'Why try a second model', 'What is the best reason to try a second model?', array['experimentation', 'evaluation'], array['Keep the test set fixed.'], 'Trying another model on the same test set shows whether it is a genuine improvement.', 'multiple_choice', '["to see if performance improves on the same test","to use more features","to avoid evaluating the first model","to make the code longer"]'::jsonb, 'to see if performance improves on the same test')
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
