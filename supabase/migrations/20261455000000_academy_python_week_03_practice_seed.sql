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
    ('week-3-repeating-and-organizing-data', 301, 'beginner', 'Repeating a set number of times', 'Which function is commonly used to make a for loop repeat a set number of times?', array['for loops'], array['It produces a sequence of numbers.'], 'range(n) gives the numbers 0 up to n - 1, and the for loop uses them one by one.', 'multiple_choice', '["range","repeat","loop","count"]'::jsonb, 'range'),
    ('week-3-repeating-and-organizing-data', 302, 'beginner', 'The first index', 'What is the index of the first item in a Python list?', array['indexing', 'lists'], array['Python counts from a different number than people do.'], 'List positions start at 0.', 'multiple_choice', '["0","1","-1","First"]'::jsonb, '0'),
    ('week-3-repeating-and-organizing-data', 303, 'beginner', 'Adding to a list', 'How do you add the number 5 to the end of a list called scores?', array['lists'], array['Think of attaching something to the end.'], 'append adds one item at the end of a list.', 'multiple_choice', '["scores.append(5)","scores.add(5)","scores.push(5)","scores.insert(5)"]'::jsonb, 'scores.append(5)'),
    ('week-3-repeating-and-organizing-data', 304, 'beginner', 'Counting items', 'What does len([4, 8, 15]) return?', array['lists'], array['Count how many items are in the list.'], 'len gives the number of items, and the list has three.', 'multiple_choice', '["3","15","4","27"]'::jsonb, '3'),
    ('week-3-repeating-and-organizing-data', 305, 'developing', 'Reading a range loop', 'What does this print?

for i in range(3):
    print(i)', array['for loops'], array['range starts counting at zero and stops before the number.'], 'range(3) gives 0, 1 and 2.', 'multiple_choice', '["0 1 2 on separate lines","1 2 3 on separate lines","0 1 2 3 on separate lines","3"]'::jsonb, '0 1 2 on separate lines'),
    ('week-3-repeating-and-organizing-data', 306, 'developing', 'Adding up a list', 'What does this print?

total = 0
for n in [1, 2, 3, 4]:
    total = total + n
print(total)', array['for loops', 'lists'], array['Keep a running total as each number is added.'], '1 + 2 + 3 + 4 is 10.', 'multiple_choice', '["10","4","24","1234"]'::jsonb, '10'),
    ('week-3-repeating-and-organizing-data', 307, 'developing', 'Reading by index', 'What does this print?

names = ["Ada", "Bayo", "Chi"]
print(names[2])', array['indexing', 'lists'], array['Remember the first item is at index 0.'], 'Index 0 is Ada, 1 is Bayo and 2 is Chi.', 'multiple_choice', '["Chi","Bayo","Ada","Error"]'::jsonb, 'Chi'),
    ('week-3-repeating-and-organizing-data', 308, 'developing', 'A counting while loop', 'What does this print?

count = 0
while count < 3:
    count = count + 1
print(count)', array['while loops'], array['The loop stops as soon as the condition becomes false.'], 'count goes 1, 2, 3, and at 3 the condition count < 3 is false, so the loop ends.', 'multiple_choice', '["3","2","0","It never stops"]'::jsonb, '3'),
    ('week-3-repeating-and-organizing-data', 309, 'challenge', 'Index out of range', 'What happens when this runs?

scores = [5, 8, 12]
print(scores[3])', array['indexing', 'basic debugging'], array['Count the positions starting from 0.'], 'The valid indexes are 0, 1 and 2, so index 3 raises an IndexError.', 'multiple_choice', '["IndexError: the list has no index 3","It prints 12","It prints 0","It prints None"]'::jsonb, 'IndexError: the list has no index 3'),
    ('week-3-repeating-and-organizing-data', 310, 'challenge', 'A loop that never ends', 'Why does this loop never stop?

n = 1
while n < 5:
    print(n)', array['while loops', 'basic debugging'], array['Look at whether n changes inside the loop.'], 'n stays 1, so n < 5 is always true. Adding n = n + 1 inside the loop fixes it.', 'multiple_choice', '["n never changes, so the loop never ends","range is missing","print needs a return","n must start at 0"]'::jsonb, 'n never changes, so the loop never ends'),
    ('week-3-repeating-and-organizing-data', 311, 'challenge', 'Finding an average', 'What does this print?

total = 0
for n in [2, 4, 6]:
    total = total + n
print(total / 3)', array['for loops', 'lists'], array['Add the numbers first, then divide.'], 'The total is 12, and 12 / 3 is 4.0. Division in Python gives a decimal result.', 'multiple_choice', '["4.0","12","4","3.0"]'::jsonb, '4.0'),
    ('week-3-repeating-and-organizing-data', 312, 'challenge', 'Finding the biggest value', 'What does this print?

nums = [3, 7, 2]
biggest = nums[0]
for n in nums:
    if n > biggest:
        biggest = n
print(biggest)', array['for loops', 'lists', 'if'], array['biggest is replaced whenever a larger number appears.'], 'biggest starts at 3, becomes 7 when 7 is reached, and stays 7 after 2.', 'multiple_choice', '["7","3","2","12"]'::jsonb, '7')
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
