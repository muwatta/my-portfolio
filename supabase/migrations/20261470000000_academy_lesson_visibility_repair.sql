-- Restore published curriculum lessons that are hidden by stale status or
-- release timestamps. Preserve lesson content and unpublished Python drafts.

update public.academy_weeks week
set published = true
from public.academy_courses course
where course.id = week.course_id
  and (
    (course.slug = 'cpp-embedded-robotics' and week.week_number between 1 and 24)
    or (
      course.slug = 'python-for-ai-machine-learning'
      and week.week_number between 1 and 12
    )
  );

with week_three_lessons(lesson_number, title, objectives, content) as (
  values
    (
      1,
      'Arithmetic operators',
      array['Use arithmetic operators to calculate values in a C++ program.'],
      jsonb_build_object(
        'summary', 'Use arithmetic operators to calculate values in a C++ program.',
        'paragraphs', jsonb_build_array(
          'C++ arithmetic operators include addition (+), subtraction (-), multiplication (*), and division (/). Use them to calculate totals and convert sensor readings.',
          'When both values are integers, division drops the fractional part. Use a floating-point value when the decimal part matters.'
        ),
        'practical_exercise', 'Calculate the total and average of three sensor readings, then compare the result with a hand calculation.',
        'verification', jsonb_build_array('The total matches the three readings added together', 'The average uses the correct data type')
      )
    ),
    (
      2,
      'Comparison operators',
      array['Compare values with C++ comparison operators and interpret the Boolean result.'],
      jsonb_build_object(
        'summary', 'Compare values with C++ comparison operators.',
        'paragraphs', jsonb_build_array(
          'Comparison operators such as ==, !=, <, >, <=, and >= compare two values and produce true or false.',
          'A single equals sign assigns a value. Two equals signs test whether values are equal.'
        ),
        'practical_exercise', 'Compare a sensor reading with a safe threshold and print whether it is below, equal to, or above the threshold.',
        'verification', jsonb_build_array('Each comparison produces the expected true or false result', 'Assignment and equality testing are not confused')
      )
    ),
    (
      3,
      'Logical operators',
      array['Combine Boolean conditions with the C++ logical AND, OR, and NOT operators.'],
      jsonb_build_object(
        'summary', 'Combine Boolean conditions with the C++ logical operators.',
        'paragraphs', jsonb_build_array(
          'The && operator is true when both conditions are true; || is true when either condition is true; ! reverses a Boolean value.',
          'Combining sensor checks lets a program make decisions from more than one input.'
        ),
        'practical_exercise', 'Use two simulated sensor readings to decide whether a robot should move only when the path is clear and the battery is ready.',
        'verification', jsonb_build_array('The combined condition matches the stated rule', 'Test cases cover true and false inputs')
      )
    ),
    (
      4,
      'Assignment operators and expressions',
      array['Update variables with assignment operators and evaluate simple C++ expressions.'],
      jsonb_build_object(
        'summary', 'Update variables with assignment operators and evaluate expressions.',
        'paragraphs', jsonb_build_array(
          'The = operator stores a value. Compound operators such as +=, -=, *=, and /= update a variable using its current value.',
          'An expression combines values and operators. Parentheses make the intended order of calculation clear.'
        ),
        'practical_exercise', 'Track a robot battery estimate by applying several energy-use changes, then print the final value.',
        'verification', jsonb_build_array('Each update changes the variable as expected', 'Parentheses make calculation order clear')
      )
    )
)
insert into public.academy_lessons (
  week_id,
  title,
  slug,
  lesson_number,
  objectives,
  content,
  published,
  status,
  sort_order
)
select
  week.id,
  lesson.title,
  'cpp-week-3-lesson-' || lesson.lesson_number,
  lesson.lesson_number,
  lesson.objectives,
  lesson.content,
  true,
  'published',
  lesson.lesson_number
from week_three_lessons lesson
join public.academy_weeks week on week.week_number = 3
join public.academy_courses course
  on course.id = week.course_id
 and course.slug = 'cpp-embedded-robotics'
on conflict (week_id, lesson_number) do update
set published = true,
    status = 'published',
    release_at = null;

-- Every lesson in the 24-week C++ curriculum is intended to be available.
-- Earlier curriculum repairs set the published flag but could leave a stale
-- lifecycle status or a scheduled release timestamp that hides the lesson.
update public.academy_lessons lesson
set published = true,
    status = 'published',
    release_at = null
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
where lesson.week_id = week.id
  and course.slug = 'cpp-embedded-robotics'
  and week.week_number between 1 and 24
  and lesson.lesson_number between 1 and 4;

-- Python's published flag is the curriculum editor's release choice. Repair
-- lifecycle metadata only for those released lessons, leaving drafts private.
update public.academy_lessons lesson
set status = 'published',
    release_at = null
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
where lesson.week_id = week.id
  and course.slug = 'python-for-ai-machine-learning'
  and week.week_number between 1 and 12
  and lesson.published;

with ordered_lessons as (
  select
    lesson.id,
    lag(lesson.id) over (
      order by week.week_number, lesson.sort_order, lesson.lesson_number, lesson.id
    ) as previous_lesson_id
  from public.academy_lessons lesson
  join public.academy_weeks week on week.id = lesson.week_id
  join public.academy_courses course on course.id = week.course_id
  where course.slug in (
      'cpp-embedded-robotics',
      'python-for-ai-machine-learning'
    )
    and lesson.published
    and lesson.status = 'published'
)
update public.academy_lessons lesson
set prerequisite_lesson_id = ordered_lessons.previous_lesson_id
from ordered_lessons
where lesson.id = ordered_lessons.id;

notify pgrst, 'reload schema';
