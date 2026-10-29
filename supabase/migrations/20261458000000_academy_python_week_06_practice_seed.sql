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
    ('week-6-meet-your-data', 601, 'beginner', 'What a row holds', 'In a table, what is a row?', array['rows', 'datasets'], array['Think of one student''s line in a spreadsheet.'], 'A row holds one complete record, such as one student''s details.', 'multiple_choice', '["one record of data","the name of a column","all the files together","a finished chart"]'::jsonb, 'one record of data'),
    ('week-6-meet-your-data', 602, 'beginner', 'What a column holds', 'In a table, what is a column?', array['columns', 'datasets'], array['Every row has the same fields.'], 'A column is one field, and every row has a value for it.', 'multiple_choice', '["a field shared by every row","one complete record","a single number","a chart title"]'::jsonb, 'a field shared by every row'),
    ('week-6-meet-your-data', 603, 'beginner', 'Values in a CSV', 'In a CSV file, what usually separates values on one line?', array['CSV'], array['Look at what the letters CSV stand for.'], 'CSV means comma-separated values, so commas separate the fields.', 'multiple_choice', '["a comma","a full stop","a space","a colon"]'::jsonb, 'a comma'),
    ('week-6-meet-your-data', 604, 'beginner', 'Choosing a feature', 'Which of these is a feature for predicting an exam score?', array['features', 'labels'], array['A feature is information you know before predicting.'], 'Hours studied is known before the exam, so it can be a feature. The score is the label.', 'multiple_choice', '["hours studied","exam score","final grade","teacher''s report"]'::jsonb, 'hours studied'),
    ('week-6-meet-your-data', 605, 'developing', 'Counting data rows', 'What does this print?

import csv
text = "name,score\nAda,90\nBayo,80\n"
rows = list(csv.reader(text.splitlines()))
print(len(rows) - 1)', array['CSV', 'rows'], array['The first line is the header, not data.'], 'There are three lines in total; removing the header leaves two data rows.', 'multiple_choice', '["2","3","1","0"]'::jsonb, '2'),
    ('week-6-meet-your-data', 606, 'developing', 'Reading the header', 'What does this print?

import csv
text = "name,score\nAda,90\n"
rows = list(csv.reader(text.splitlines()))
print(rows[0])', array['CSV', 'columns'], array['The first row is the header.'], 'Index 0 is the header line, read as a list of two strings.', 'multiple_choice', '["[''name'', ''score'']","[''Ada'', ''90'']","name,score","[''name'']"]'::jsonb, '[''name'', ''score'']'),
    ('week-6-meet-your-data', 607, 'developing', 'Reading one column', 'What does this print?

import csv
text = "name,score\nAda,90\nBayo,80\n"
rows = list(csv.reader(text.splitlines()))
scores = [row[1] for row in rows[1:]]
print(scores)', array['columns', 'CSV'], array['Index 1 is the second column.'], 'row[1] is the score column, and CSV values arrive as strings.', 'multiple_choice', '["[''90'', ''80'']","[''Ada'', ''Bayo'']","[90, 80]","[''90'']"]'::jsonb, '[''90'', ''80'']'),
    ('week-6-meet-your-data', 608, 'developing', 'Finding the label', 'The header is name, age, hours_studied, score. For the row ["Ada", 14, 5, 90], which value is the label to predict?', array['labels', 'features'], array['The label is what you want to predict at the end.'], 'The score is the outcome to predict, so 90 is the label.', 'multiple_choice', '["90","Ada","14","5"]'::jsonb, '90'),
    ('week-6-meet-your-data', 609, 'challenge', 'Rows and width', 'What does this print?

import csv
text = "a,b,c\n1,2,3\n4,5,6\n"
rows = list(csv.reader(text.splitlines()))
print(len(rows), len(rows[0]))', array['rows', 'columns'], array['The header counts as one of the lines.'], 'There are three lines and each line has three fields, so the result is 3 3.', 'multiple_choice', '["3 3","2 3","3 2","6 3"]'::jsonb, '3 3'),
    ('week-6-meet-your-data', 610, 'challenge', 'Spotting a missing value', 'What does this print?

import csv
text = "name,score\nAda,\nBayo,80\n"
rows = list(csv.reader(text.splitlines()))
print(rows[1][1] == "")', array['datasets', 'columns'], array['An empty field is not a number.'], 'Ada''s score field is empty, so comparing it with an empty string gives True.', 'multiple_choice', '["True","False","None","Error"]'::jsonb, 'True'),
    ('week-6-meet-your-data', 611, 'challenge', 'Adding text instead of numbers', 'What does this print?

import csv
text = "name,score\nAda,90\nBayo,80\n"
rows = list(csv.reader(text.splitlines()))
scores = [row[1] for row in rows[1:]]
print(scores[0] + scores[1])', array['CSV', 'data types'], array['Both scores are still text, so + joins them.'], 'CSV values arrive as strings, so + joins "90" and "80" into 9080 instead of adding them.', 'multiple_choice', '["9080","170","90","Error"]'::jsonb, '9080'),
    ('week-6-meet-your-data', 612, 'challenge', 'Counting records', 'What does this print?

import csv
text = "name,age,score\n" + "x,1,2\n" * 4
rows = list(csv.reader(text.splitlines()))
print(len(rows) - 1)', array['rows', 'datasets'], array['Subtract the header from the total lines.'], 'The header plus four data lines is five lines, so removing the header leaves four records.', 'multiple_choice', '["4","5","3","12"]'::jsonb, '4')
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
