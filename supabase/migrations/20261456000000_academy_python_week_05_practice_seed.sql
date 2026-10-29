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
    ('week-5-files-and-errors', 501, 'beginner', 'Opening a file for writing', 'Which mode letter opens a file for writing?', array['writing files'], array['Think of the first letter of the action.'], '"w" opens a file for writing. "r" opens it for reading.', 'multiple_choice', '["w","r","d","s"]'::jsonb, 'w'),
    ('week-5-files-and-errors', 502, 'beginner', 'Catching errors', 'Which pair of keywords lets a program handle an error without crashing?', array['exception handling'], array['One block attempts the risky code, the other handles failure.'], 'Code that might fail goes in try, and the recovery code goes in except.', 'multiple_choice', '["try and except","if and else","for and while","def and return"]'::jsonb, 'try and except'),
    ('week-5-files-and-errors', 503, 'beginner', 'A bad conversion', 'Which error does int("abc") raise?', array['exception handling'], array['The text is the wrong kind of value for int.'], 'int cannot turn the text "abc" into a number, so it raises a ValueError.', 'multiple_choice', '["ValueError","IndexError","KeyError","FileNotFoundError"]'::jsonb, 'ValueError'),
    ('week-5-files-and-errors', 504, 'beginner', 'A missing file', 'Which error occurs when you open a file for reading and it does not exist?', array['reading files', 'exception handling'], array['The error name says what could not be found.'], 'Opening a file that does not exist for reading raises FileNotFoundError.', 'multiple_choice', '["FileNotFoundError","ValueError","ZeroDivisionError","TypeError"]'::jsonb, 'FileNotFoundError'),
    ('week-5-files-and-errors', 505, 'developing', 'Catching a division error', 'What does this print?

try:
    print(10 / 0)
except ZeroDivisionError:
    print("oops")', array['exception handling'], array['Dividing by zero is caught by the except block.'], '10 / 0 raises ZeroDivisionError, so the except block runs and prints the message.', 'multiple_choice', '["oops","Infinity","0","ZeroDivisionError"]'::jsonb, 'oops'),
    ('week-5-files-and-errors', 506, 'developing', 'When nothing goes wrong', 'What does this print?

try:
    n = int("12")
    print(n + 1)
except ValueError:
    print("bad")', array['exception handling'], array['Does int("12") succeed?'], 'int("12") works, so no error occurs and 12 + 1 gives 13.', 'multiple_choice', '["13","bad","121","12"]'::jsonb, '13'),
    ('week-5-files-and-errors', 507, 'developing', 'The program keeps going', 'What does this print?

try:
    n = int("x")
except ValueError:
    print("bad number")
print("done")', array['exception handling'], array['Once the error is handled, the program carries on.'], 'The error is caught, so the program prints bad number and then continues to the last line.', 'multiple_choice', '["bad number then done on two lines","done only","bad number only","The program crashes"]'::jsonb, 'bad number then done on two lines'),
    ('week-5-files-and-errors', 508, 'developing', 'What was written', 'After this code runs, what does a.txt contain?

with open("a.txt", "w") as f:
    f.write("Hi")', array['writing files'], array['Look at what is passed to write.'], 'write puts the given text into the file.', 'multiple_choice', '["Hi","Nothing","a.txt","w"]'::jsonb, 'Hi'),
    ('week-5-files-and-errors', 509, 'challenge', 'Writing twice', 'What does a.txt contain after this runs?

with open("a.txt", "w") as f:
    f.write("one")
with open("a.txt", "w") as f:
    f.write("two")', array['writing files'], array['Mode w starts the file fresh each time.'], 'Opening with "w" erases the old content first, so only the second write remains.', 'multiple_choice', '["two","onetwo","one","one and two on separate lines"]'::jsonb, 'two'),
    ('week-5-files-and-errors', 510, 'challenge', 'What read gives back', 'a.txt exists and contains text. What does this print?

with open("a.txt") as f:
    data = f.read()
print(type(data))', array['reading files'], array['Think about what a text file hands you.'], 'read returns the whole file content as one string.', 'multiple_choice', '["<class ''str''>","<class ''list''>","<class ''int''>","<class ''file''>"]'::jsonb, '<class ''str''>'),
    ('week-5-files-and-errors', 511, 'challenge', 'A safe default', 'missing.txt does not exist. What does this print?

try:
    data = open("missing.txt").read()
except FileNotFoundError:
    data = ""
print(len(data))', array['reading files', 'exception handling'], array['Which branch runs when the file is missing?'], 'Opening fails, the except block sets data to an empty string, and its length is 0.', 'multiple_choice', '["0","1","FileNotFoundError","None"]'::jsonb, '0'),
    ('week-5-files-and-errors', 512, 'challenge', 'Which except runs', 'What does this print?

try:
    x = int("5")
    y = 10 / 0
except ZeroDivisionError:
    print("A")
except ValueError:
    print("B")', array['exception handling'], array['int("5") works, so find the line that fails.'], 'int("5") succeeds. 10 / 0 raises ZeroDivisionError, so the first except runs.', 'multiple_choice', '["A","B","AB","Error"]'::jsonb, 'A')
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
