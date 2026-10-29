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
    ('week-9-your-first-model', 901, 'beginner', 'Training a model', 'Which scikit-learn method trains a model on data?', array['fit', 'scikit-learn'], array['It is where learning happens.'], 'fit trains the model by learning from the training rows.', 'multiple_choice', '["fit","predict","split","score"]'::jsonb, 'fit'),
    ('week-9-your-first-model', 902, 'beginner', 'Making a prediction', 'Which scikit-learn method asks a trained model for predictions?', array['predict', 'scikit-learn'], array['It answers for new rows.'], 'predict returns the model''s answers for the rows you give it.', 'multiple_choice', '["predict","fit","split","read"]'::jsonb, 'predict'),
    ('week-9-your-first-model', 903, 'beginner', 'Splitting the data', 'What does train_test_split do?', array['train_test_split'], array['One part teaches, the other checks.'], 'train_test_split separates rows so the model can be trained and then checked on unseen rows.', 'multiple_choice', '["it divides data into training and testing parts","it trains the model","it improves accuracy","it deletes the labels"]'::jsonb, 'it divides data into training and testing parts'),
    ('week-9-your-first-model', 904, 'beginner', 'What accuracy means', 'What does accuracy measure?', array['accuracy'], array['Correct out of total.'], 'Accuracy is the fraction of predictions that match the true answer.', 'multiple_choice', '["the share of correct predictions","the training time","the number of features","the size of the data"]'::jsonb, 'the share of correct predictions'),
    ('week-9-your-first-model', 905, 'developing', 'Three out of four', 'What does this print?

correct = 3
total = 4
print(correct / total)', array['accuracy'], array['Divide the correct count by the total.'], '3 divided by 4 is 0.75.', 'multiple_choice', '["0.75","75","3","4"]'::jsonb, '0.75'),
    ('week-9-your-first-model', 906, 'developing', 'Splitting a list', 'What does this print?

rows = list(range(10))
test = rows[:2]
train = rows[2:]
print(len(train), len(test))', array['train_test_split'], array['Two rows are held out for testing.'], 'The first two rows become the test set and the remaining eight are the training set.', 'multiple_choice', '["8 2","2 8","10 2","8 10"]'::jsonb, '8 2'),
    ('week-9-your-first-model', 907, 'developing', 'The right order', 'Which order is correct for training and checking a model?', array['train_test_split', 'fit', 'predict', 'accuracy'], array['Hold data back before training.'], 'Split first, then fit on training data, predict on test data, and score the predictions.', 'multiple_choice', '["split, fit, predict, score","fit, split, score, predict","predict, fit, split, score","score, predict, fit, split"]'::jsonb, 'split, fit, predict, score'),
    ('week-9-your-first-model', 908, 'developing', 'Counting matches', 'What does this print?

y_true = [1, 0, 1, 1]
y_pred = [1, 0, 0, 1]
print(sum(a == b for a, b in zip(y_true, y_pred)))', array['accuracy'], array['Count the positions where the two lists agree.'], 'They agree at three of the four positions, so the sum of matches is 3.', 'multiple_choice', '["3","4","1","0"]'::jsonb, '3'),
    ('week-9-your-first-model', 909, 'challenge', 'A calculated accuracy', 'What does this print?

y_true = [1, 1, 0, 0]
y_pred = [1, 0, 0, 1]
correct = sum(a == b for a, b in zip(y_true, y_pred))
print(correct / len(y_true))', array['accuracy'], array['Count the matches, then divide by the number of rows.'], 'Two of the four predictions match, so 2 / 4 is 0.5.', 'multiple_choice', '["0.5","0.25","2","0.75"]'::jsonb, '0.5'),
    ('week-9-your-first-model', 910, 'challenge', 'Fitting the wrong rows', 'Which line is the mistake in this code?

X_train, X_test, y_train, y_test = train_test_split(X, y)
model.fit(X_test, y_test)', array['fit', 'train_test_split'], array['Training should use the training part.'], 'The model must be fitted on the training rows, not the test rows.', 'multiple_choice', '["fit uses X_test and y_test","the split line is wrong","test rows should be deleted","fit should come before the split"]'::jsonb, 'fit uses X_test and y_test'),
    ('week-9-your-first-model', 911, 'challenge', 'The training share', 'What does this print?

train = [1, 2, 3, 4, 5, 6, 7, 8]
test = [9, 10]
print(len(train) / (len(train) + len(test)))', array['train_test_split'], array['This is the share used for training.'], 'Eight of ten rows are for training, so 8 / 10 is 0.8.', 'multiple_choice', '["0.8","0.2","8","10"]'::jsonb, '0.8'),
    ('week-9-your-first-model', 912, 'challenge', 'Reading an accuracy of 0.5', 'On a balanced two-class problem, a model scores 0.5 accuracy. What does this suggest?', array['accuracy', 'classification'], array['Half right on two balanced classes is chance.'], 'With two balanced classes, about half the answers are right by chance, so 0.5 suggests no real skill.', 'multiple_choice', '["it is no better than guessing","it is perfectly accurate","it has overfitted","it cannot predict at all"]'::jsonb, 'it is no better than guessing')
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
