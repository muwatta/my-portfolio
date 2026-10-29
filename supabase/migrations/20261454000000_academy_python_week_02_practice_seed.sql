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
    ('week-2-making-decisions', 201, 'beginner', 'Checking equality', 'Which operator checks whether two values are equal?', array['comparisons'], array['One equals sign stores a value instead.'], '== compares two values. A single = assigns a value to a name.', 'multiple_choice', '["==","=","!=","=>"]'::jsonb, '=='),
    ('week-2-making-decisions', 202, 'beginner', 'The remainder operator', 'What does 7 % 3 give?', array['operators'], array['It is the remainder after dividing.'], '7 divided by 3 is 2 with 1 left over, so 7 % 3 is 1.', 'multiple_choice', '["1","2","0","3"]'::jsonb, '1'),
    ('week-2-making-decisions', 203, 'beginner', 'The fallback branch', 'Which keyword runs code when none of the earlier conditions in an if chain were true?', array['if', 'else'], array['It has no condition of its own.'], 'else is the fallback branch and has no condition.', 'multiple_choice', '["else","elif","then","otherwise"]'::jsonb, 'else'),
    ('week-2-making-decisions', 204, 'beginner', 'A comparison result', 'What does print(5 > 2) show?', array['comparisons'], array['Comparisons answer yes or no.'], '5 > 2 is a true statement, so Python gives the Boolean value True.', 'multiple_choice', '["True","5","2","Error"]'::jsonb, 'True'),
    ('week-2-making-decisions', 205, 'developing', 'Following an if chain', 'What does this print?

x = 15
if x > 20:
    print("big")
elif x > 10:
    print("medium")
else:
    print("small")', array['if', 'elif', 'else'], array['Check the conditions from the top and stop at the first true one.'], '15 is not above 20, but it is above 10, so the elif branch runs.', 'multiple_choice', '["medium","big","small","big and medium"]'::jsonb, 'medium'),
    ('week-2-making-decisions', 206, 'developing', 'Using and', 'What does this print?

age = 16
print(age >= 18 and age < 65)', array['logical operators'], array['Both sides of and must hold.'], 'age >= 18 is False, so the whole and expression is False.', 'multiple_choice', '["False","True","16","Error"]'::jsonb, 'False'),
    ('week-2-making-decisions', 207, 'developing', 'Pass or fail', 'What does this print?

score = 45
if score >= 50:
    print("Pass")
else:
    print("Fail")', array['if', 'else'], array['Is 45 at least 50?'], '45 is below 50, so the else branch runs.', 'multiple_choice', '["Fail","Pass","45","Nothing is printed"]'::jsonb, 'Fail'),
    ('week-2-making-decisions', 208, 'developing', 'Order of operations', 'What does this print?

print(10 - 4 * 2)', array['operators'], array['Multiplication happens before subtraction.'], '4 * 2 is 8 first, then 10 - 8 is 2.', 'multiple_choice', '["2","12","6","8"]'::jsonb, '2'),
    ('week-2-making-decisions', 209, 'challenge', 'Two separate ifs', 'What does this print?

mark = 70
if mark > 50:
    print("pass")
if mark > 60:
    print("merit")', array['if', 'elif'], array['Are these one chain or two separate checks?'], 'Each if is checked on its own. 70 passes both, so both lines print. With elif, only the first match would run.', 'multiple_choice', '["pass then merit on two lines","pass only","merit only","Nothing is printed"]'::jsonb, 'pass then merit on two lines'),
    ('week-2-making-decisions', 210, 'challenge', 'Using or', 'What does this print?

temp = 30
if temp > 25 or temp < 0:
    print("extreme")
else:
    print("normal")', array['logical operators', 'if'], array['Only one side of or needs to be true.'], 'temp > 25 is True, so the or expression is True.', 'multiple_choice', '["extreme","normal","Nothing is printed","Error"]'::jsonb, 'extreme'),
    ('week-2-making-decisions', 211, 'challenge', 'Fixing a broken condition', 'This code gives a SyntaxError. Which change fixes it?

score = 80
if score = 80:
    print("full")', array['comparisons', 'if'], array['Comparing and storing use different symbols.'], 'Inside an if you compare with ==. A single = is assignment and is not allowed there.', 'multiple_choice', '["Change = to == in the if line","Add a colon after print","Change if to elif","Indent the if line"]'::jsonb, 'Change = to == in the if line'),
    ('week-2-making-decisions', 212, 'challenge', 'Using not', 'What does this print?

n = 5
if not n > 10:
    print("A")
else:
    print("B")', array['logical operators', 'if'], array['Work out n > 10 first, then flip it.'], '5 > 10 is False, and not False is True, so A prints.', 'multiple_choice', '["A","B","AB","Error"]'::jsonb, 'A')
) as v(lesson_slug, n, difficulty, title, instructions, expected_concepts, hints, explanation, question_type, choices, correct_answer)
  on v.lesson_slug = l.slug
where c.slug = 'python-for-ai-machine-learning'
on conflict (lesson_id, practice_question_number) where practice_session_id is null do nothing;
