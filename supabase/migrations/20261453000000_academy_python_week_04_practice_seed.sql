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
    ('week-4-reusable-code-and-dictionaries', 101, 'beginner', 'Sending a value back', 'Which keyword sends a value back from a function to the code that called it?', array['return', 'functions'], array['Think about what a function hands over when it finishes.'], 'return sends a value back to the caller so it can be stored or reused. print only shows text on screen.', 'multiple_choice', '["return","print","def","input"]'::jsonb, 'return'),
    ('week-4-reusable-code-and-dictionaries', 102, 'beginner', 'No return statement', 'What does a Python function give back if it has no return statement?', array['return', 'functions'], array['Python still gives back a special value that means nothing.'], 'A function without return gives back None.', 'multiple_choice', '["None","0","An empty string","An error message"]'::jsonb, 'None'),
    ('week-4-reusable-code-and-dictionaries', 103, 'beginner', 'Adding a dictionary entry', 'How do you add a new key and value to a dictionary called d?', array['dictionaries', 'keys'], array['Use the same brackets you use to look a value up.'], 'Assigning with square brackets stores a value under a key.', 'multiple_choice', '["d[key] = value","d.add(key, value)","d.append(key, value)","d.push(key, value)"]'::jsonb, 'd[key] = value'),
    ('week-4-reusable-code-and-dictionaries', 104, 'beginner', 'What a parameter is', 'What is a parameter?', array['parameters', 'functions'], array['Parameters sit inside the brackets after the function name.'], 'Parameters name the inputs a function accepts. The caller supplies the values.', 'multiple_choice', '["A name for an input a function accepts","A value the function sends back","A line that calls the function","A comment above the function"]'::jsonb, 'A name for an input a function accepts'),
    ('week-4-reusable-code-and-dictionaries', 105, 'developing', 'Adding two numbers', 'What does this print?

def add(a, b):
    return a + b

print(add(2, 3))', array['return values', 'functions'], array['Follow the two numbers into the function.'], 'add returns a + b, so add(2, 3) gives 5.', 'multiple_choice', '["5","23","None","a + b"]'::jsonb, '5'),
    ('week-4-reusable-code-and-dictionaries', 106, 'developing', 'Doubling a number', 'What does this print?

def double(n):
    return n * 2

print(double(4))', array['return values', 'parameters'], array['Work out n * 2 with n set to 4.'], 'double returns n * 2, so double(4) gives 8.', 'multiple_choice', '["8","4","16","44"]'::jsonb, '8'),
    ('week-4-reusable-code-and-dictionaries', 107, 'developing', 'Counting dictionary keys', 'What does this print?

student = {"name": "Amina"}
student["score"] = 90
print(len(student))', array['dictionaries', 'keys'], array['Count the keys after the new one is added.'], 'The dictionary now has two keys, name and score, so len gives 2.', 'multiple_choice', '["2","1","3","90"]'::jsonb, '2'),
    ('week-4-reusable-code-and-dictionaries', 108, 'developing', 'Reading a dictionary value', 'What does this print?

student = {"name": "Amina", "score": 80}
print(student["score"])', array['dictionaries', 'keys'], array['Look at which key the square brackets name.'], 'student["score"] looks up the value stored under the key score, which is 80.', 'multiple_choice', '["80","score","Amina","Error"]'::jsonb, '80'),
    ('week-4-reusable-code-and-dictionaries', 109, 'challenge', 'Fixing a missing return', 'This prints None instead of 6. Which change fixes it?

def total(nums):
    t = 0
    for n in nums:
        t = t + n

print(total([1, 2, 3]))', array['return', 'loops'], array['Check what the function hands back after the loop finishes.'], 'The running total is in t but never returned. return n inside the loop would exit after the first number.', 'multiple_choice', '["Add return t as the last line inside total","Add return n inside the for loop","Change print(total([1, 2, 3])) to return(total([1, 2, 3]))","Add t = 0 at the end of the file"]'::jsonb, 'Add return t as the last line inside total'),
    ('week-4-reusable-code-and-dictionaries', 110, 'challenge', 'print versus return', 'What happens when this runs?

def add(a, b):
    print(a + b)

x = add(2, 3)
print(x + 1)', array['return', 'print'], array['Look at what add hands back, not what it shows on screen.'], 'add prints 5 but returns None. x is None, and None + 1 raises a TypeError.', 'multiple_choice', '["It prints 5, then raises a TypeError","It prints 5, then 6","It prints 6","It prints 5 only"]'::jsonb, 'It prints 5, then raises a TypeError'),
    ('week-4-reusable-code-and-dictionaries', 111, 'challenge', 'A function that builds a record', 'What does this print?

def make_record(name, score):
    return {"name": name, "score": score}

r = make_record("Ife", 72)
print(r["name"])', array['dictionaries', 'parameters', 'return values'], array['Find what make_record hands back, then check which key is read.'], 'make_record returns a dictionary, and r["name"] reads the value stored under name.', 'multiple_choice', '["Ife","name","72","Error"]'::jsonb, 'Ife'),
    ('week-4-reusable-code-and-dictionaries', 112, 'challenge', 'Updating a stored value', 'What does this print?

scores = {"Ada": 70, "Bayo": 85}
scores["Ada"] = scores["Ada"] + 10
print(scores["Ada"])', array['dictionaries', 'keys'], array['The middle line changes a stored value before the last line reads it.'], 'The middle line replaces Ada''s score with 70 + 10, so the last line prints 80.', 'multiple_choice', '["80","70","10","Error"]'::jsonb, '80')
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
