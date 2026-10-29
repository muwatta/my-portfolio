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
    ('week-7-exploring-data', 701, 'beginner', 'Finding an average', 'What is the average of the numbers 2, 4 and 6?', array['averages'], array['Add them, then divide by how many there are.'], '2 + 4 + 6 is 12, and 12 divided by 3 is 4.', 'multiple_choice', '["4","12","3","6"]'::jsonb, '4'),
    ('week-7-exploring-data', 702, 'beginner', 'Showing change over time', 'Which chart is best for showing how a value changes over time?', array['charts'], array['It runs from left to right.'], 'A line chart connects values in order, which makes a trend over time easy to see.', 'multiple_choice', '["line chart","pie chart","scatter plot","a table"]'::jsonb, 'line chart'),
    ('week-7-exploring-data', 703, 'beginner', 'Arrays for numbers', 'Which structure is designed for fast numerical work on many values?', array['NumPy'], array['Its name suggests numbers.'], 'A NumPy array stores many numbers and supports fast arithmetic on them.', 'multiple_choice', '["NumPy array","a single string","a text file","a comment"]'::jsonb, 'NumPy array'),
    ('week-7-exploring-data', 704, 'beginner', 'What an average tells you', 'What does an average summarize about a set of values?', array['averages'], array['It sits around the middle of the values.'], 'An average gives a single typical value for the whole set.', 'multiple_choice', '["a typical value","the largest value","the number of values","the order of values"]'::jsonb, 'a typical value'),
    ('week-7-exploring-data', 705, 'developing', 'Averaging a list', 'What does this print?

values = [10, 20, 30]
print(sum(values) / len(values))', array['averages'], array['In Python 3, / gives a decimal result.'], 'The total is 60 and there are three values, so 60 / 3 is 20.0.', 'multiple_choice', '["20.0","20","60","3"]'::jsonb, '20.0'),
    ('week-7-exploring-data', 706, 'developing', 'Finding the spread', 'What does this print?

values = [1, 2, 3, 4]
print(max(values) - min(values))', array['Pandas'], array['Subtract the smallest from the largest.'], 'The largest is 4 and the smallest is 1, so the difference is 3.', 'multiple_choice', '["3","4","1","10"]'::jsonb, '3'),
    ('week-7-exploring-data', 707, 'developing', 'Comparing categories', 'Which chart is best for comparing a value across separate categories?', array['charts'], array['It uses separate bars for each category.'], 'A bar chart gives each category its own bar, which makes comparison easy.', 'multiple_choice', '["bar chart","line chart","scatter plot","a single number"]'::jsonb, 'bar chart'),
    ('week-7-exploring-data', 708, 'developing', 'Averaging equal values', 'What does this print?

nums = [5, 5, 5]
print(sum(nums) / len(nums))', array['averages'], array['All the values are the same.'], 'The total is 15 and there are three values, so the average is 5.0.', 'multiple_choice', '["5.0","5","15","3"]'::jsonb, '5.0'),
    ('week-7-exploring-data', 709, 'challenge', 'Averaging with a loop', 'What does this print?

scores = [80, 90, 70]
total = 0
for s in scores:
    total = total + s
print(total / len(scores))', array['averages', 'Pandas'], array['Divide the total by the number of scores.'], 'The loop adds to 240, and 240 divided by 3 is 80.0.', 'multiple_choice', '["80.0","240","3","80"]'::jsonb, '80.0'),
    ('week-7-exploring-data', 710, 'challenge', 'Two numeric columns', 'Which chart is best for showing the relationship between two numeric columns?', array['charts'], array['It places one dot for each row.'], 'A scatter plot places one dot per row, so a relationship between two numbers is visible.', 'multiple_choice', '["scatter plot","pie chart","bar chart","line chart"]'::jsonb, 'scatter plot'),
    ('week-7-exploring-data', 711, 'challenge', 'Range of prices', 'What does this print?

prices = [100, 200, 300, 400]
print(max(prices) - min(prices))', array['NumPy'], array['Subtract the smallest from the largest.'], 'The largest is 400 and the smallest is 100, so the difference is 300.', 'multiple_choice', '["300","1000","200","400"]'::jsonb, '300'),
    ('week-7-exploring-data', 712, 'challenge', 'An uneven division', 'What does this print?

marks = [3, 4]
print(sum(marks) / len(marks))', array['averages'], array['The total does not divide evenly by two.'], 'The total is 7 and there are two values, so the average is 3.5.', 'multiple_choice', '["3.5","3","7","4"]'::jsonb, '3.5')
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
