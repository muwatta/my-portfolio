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
    ('capstone-ask-a-useful-question', 1201, 'beginner', 'Starting the capstone', 'A reproducible investigation should start with what?', array['problem framing'], array['Decide what you are trying to find out.'], 'A clear question and goal keep the investigation focused and let you judge whether it succeeded.', 'multiple_choice', '["a clear question and a stated goal","a finished model","a long report","a list of libraries"]'::jsonb, 'a clear question and a stated goal'),
    ('capstone-ask-a-useful-question', 1202, 'developing', 'Why synthetic data', 'Why does the capstone use synthetic classroom data?', array['responsible data use'], array['Think about privacy.'], 'Synthetic data lets you practise the full workflow without using private information about real people.', 'multiple_choice', '["it avoids exposing real personal data","it is always more accurate","it needs no cleaning","it trains faster"]'::jsonb, 'it avoids exposing real personal data'),
    ('capstone-build-a-trustworthy-table', 1203, 'beginner', 'Checking a table first', 'Before you analyse a table, what should you check?', array['data quality', 'missing values'], array['Look for gaps and outliers.'], 'Missing and unusual values can distort results, so check them before analysis.', 'multiple_choice', '["missing and unusual values","the colour of the chart","the file name length","the number of functions"]'::jsonb, 'missing and unusual values'),
    ('capstone-build-a-trustworthy-table', 1204, 'developing', 'Counting missing values', 'What does this print?

import csv
text = "room,temp\nA,20\nB,\nC,22\n"
rows = list(csv.reader(text.splitlines()))[1:]
missing = [r for r in rows if r[1] == ""]
print(len(missing))', array['missing values', 'data quality'], array['Only one row has an empty temperature.'], 'Row B has an empty temp field, so exactly one row is missing a value.', 'multiple_choice', '["1","2","3","0"]'::jsonb, '1'),
    ('capstone-clean-and-summarize', 1205, 'beginner', 'Testing a cleaning step', 'Before trusting a cleaning function, what should you do?', array['functions', 'validation'], array['Check it before trusting it.'], 'A small example with known output shows whether the function does what you intend.', 'multiple_choice', '["test it on a small example","delete the test data","make it longer","avoid using functions"]'::jsonb, 'test it on a small example'),
    ('capstone-clean-and-summarize', 1206, 'developing', 'A small cleaning function', 'What does this print?

def clean(values):
    return [v for v in values if v >= 0]
print(clean([3, -1, 0, 5]))', array['functions', 'validation'], array['Negative values are removed.'], 'The function keeps values of zero or more, so -1 is dropped and 0 is kept.', 'multiple_choice', '["[3, 0, 5]","[3, 5]","[-1]","[0, 5]"]'::jsonb, '[3, 0, 5]'),
    ('capstone-analyze-and-visualize', 1207, 'beginner', 'Designing a clear chart', 'What should a good chart do?', array['data communication', 'Matplotlib'], array['Clarity matters more than decoration.'], 'A good chart makes its main message easy to see at a glance.', 'multiple_choice', '["make one message easy to see","include every number","use many colours","hide the axis labels"]'::jsonb, 'make one message easy to see'),
    ('capstone-analyze-and-visualize', 1208, 'challenge', 'Totals by group', 'What does this print?

rows = [("A", 20), ("A", 22), ("B", 18)]
total = {}
for key, value in rows:
    total[key] = total.get(key, 0) + value
print(total)', array['Pandas groupby', 'data communication'], array['Add both A rows together.'], 'The two A values (20 and 22) are added to 42, and B stays 18.', 'multiple_choice', '["{''A'': 42, ''B'': 18}","{''A'': 20, ''B'': 18}","42","{''A'': 22, ''B'': 18}"]'::jsonb, '{''A'': 42, ''B'': 18}'),
    ('capstone-train-an-honest-baseline', 1209, 'challenge', 'Why a baseline', 'What does a baseline model give you?', array['features and target', 'regression'], array['It does not have to be complex.'], 'A baseline is a simple reference point that shows whether a more complex model adds value.', 'multiple_choice', '["a simple reference to compare against","a guaranteed best score","a replacement for the test set","a way to skip cleaning"]'::jsonb, 'a simple reference to compare against'),
    ('capstone-lab-full-pipeline', 1210, 'developing', 'Pipeline order', 'Which order matches a full data-to-model pipeline?', array['evaluation', 'scikit-learn'], array['Prepare before training, evaluate last.'], 'Inspect and clean first, then split, fit on training data, and evaluate on the test set.', 'multiple_choice', '["inspect, clean, split, fit, evaluate","fit, clean, inspect, evaluate, split","evaluate, fit, split, clean, inspect","split, evaluate, clean, fit, inspect"]'::jsonb, 'inspect, clean, split, fit, evaluate'),
    ('capstone-bug-hunt-leakage', 1211, 'challenge', 'A suspicious jump', 'Test accuracy jumps after adding a feature recorded after the outcome. What should you check?', array['data leakage', 'debugging', 'honest evaluation'], array['Can this value only be known after the result?'], 'A feature recorded after the outcome can leak the answer, making the score look better than it really is.', 'multiple_choice', '["whether the feature causes leakage","whether the file is too large","whether the chart has a title","whether the code is too short"]'::jsonb, 'whether the feature causes leakage'),
    ('capstone-present-a-responsible-data-story', 1212, 'challenge', 'Writing limitations', 'What should the limitations section of your report do?', array['responsible AI', 'communication', 'project synthesis'], array['Be clear about the boundaries of the evidence.'], 'Limitations explain where the evidence stops, so readers do not overstate what the results show.', 'multiple_choice', '["state what the results cannot support","list only the best scores","remove the test results","hide the assumptions"]'::jsonb, 'state what the results cannot support')
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
