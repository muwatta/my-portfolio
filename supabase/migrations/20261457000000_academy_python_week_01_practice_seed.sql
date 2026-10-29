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
    ('week-1-starting-to-code', 1001, 'beginner', 'What print does', 'What does print("Hello") do?', array['print'], array['It sends text to the screen.'], 'print displays the value you give it, so Hello appears on screen.', 'multiple_choice', '["It displays Hello","It stores Hello","It asks for input","It ignores the line"]'::jsonb, 'It displays Hello'),
    ('week-1-starting-to-code', 1002, 'beginner', 'Starting a comment', 'Which symbol starts a comment in Python?', array['comments'], array['It sits on the same line as the note.'], 'A # marks the rest of the line as a comment that Python ignores.', 'multiple_choice', '["#","//","/*","--"]'::jsonb, '#'),
    ('week-1-starting-to-code', 1003, 'beginner', 'Storing a number', 'Which line stores the number 7 in a variable named score?', array['variables'], array['The name goes on the left of the equals sign.'], 'score = 7 assigns 7 to the name score. A single = stores a value.', 'multiple_choice', '["score = 7","7 = score","score == 7","print(score, 7)"]'::jsonb, 'score = 7'),
    ('week-1-starting-to-code', 1004, 'beginner', 'A value with a decimal point', 'What data type is the value 3.5?', array['data types'], array['It has a decimal point.'], 'Numbers with a decimal point are floats in Python.', 'multiple_choice', '["float","integer","string","boolean"]'::jsonb, 'float'),
    ('week-1-starting-to-code', 1005, 'developing', 'Printing two items', 'What does this print?

name = "Ada"
print("Hello,", name)', array['print', 'variables'], array['print puts one space between the items it is given.'], 'print joins its items with a space, so it shows Hello, Ada.', 'multiple_choice', '["Hello, Ada","Hello,name","Ada","Hello,"]'::jsonb, 'Hello, Ada'),
    ('week-1-starting-to-code', 1006, 'developing', 'Adding two variables', 'What does this print?

x = 4
y = 2
print(x + y)', array['variables'], array['The values are numbers, so + adds them.'], 'x is 4 and y is 2, so x + y is 6.', 'multiple_choice', '["6","42","4","x + y"]'::jsonb, '6'),
    ('week-1-starting-to-code', 1007, 'developing', 'Reading input', 'The user types 12 and presses Enter. What does this print?

age = input()
print("Age:", age)', array['input'], array['input returns the text the user typed.'], 'age holds the typed text 12, so the program prints Age: 12.', 'multiple_choice', '["Age: 12","Age:","12","Age: age"]'::jsonb, 'Age: 12'),
    ('week-1-starting-to-code', 1008, 'developing', 'A commented line', 'What does this print?

# print("A")
print("B")', array['comments', 'print'], array['The first line begins with a comment symbol.'], 'The commented line never runs, so only B is printed.', 'multiple_choice', '["B","A","A then B","Nothing"]'::jsonb, 'B'),
    ('week-1-starting-to-code', 1009, 'challenge', 'The type of input', 'The user types 5 and presses Enter. What does this print?

n = input()
print(type(n).__name__)', array['input', 'data types'], array['input always hands back text.'], 'input returns a string, so its type name is str even when the text looks like a number.', 'multiple_choice', '["str","int","float","number"]'::jsonb, 'str'),
    ('week-1-starting-to-code', 1010, 'challenge', 'Finding the mistake', 'What is wrong with this code?

name = Ada
print(name)', array['data types', 'variables'], array['Text values must be wrapped in quotation marks.'], 'Without quotes Python looks for a variable called Ada, so it fails. It should be "Ada".', 'multiple_choice', '["Ada needs quotes","print should be capitalised","name should be a number","Nothing is wrong"]'::jsonb, 'Ada needs quotes'),
    ('week-1-starting-to-code', 1011, 'challenge', 'Adding text values', 'What does this print?

a = "3"
b = "4"
print(a + b)', array['data types'], array['Both values are text, so + joins them.'], 'Both are strings, so + joins them into 34 instead of adding them.', 'multiple_choice', '["34","7","3 4","Error"]'::jsonb, '34'),
    ('week-1-starting-to-code', 1012, 'challenge', 'A small calculator', 'What does this print?

price = 10
count = 3
print(price * count)', array['variables'], array['Multiply the two stored numbers.'], 'price is 10 and count is 3, so 10 * 3 is 30.', 'multiple_choice', '["30","13","103","3"]'::jsonb, '30')
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
