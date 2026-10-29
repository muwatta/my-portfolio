begin;
select plan(4);

select is(
  (
    select count(*)
    from public.academy_lessons lesson
    join public.academy_weeks week on week.id = lesson.week_id
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'python-for-ai-machine-learning'
      and lesson.published
      and (
        lesson.content = '{}'::jsonb
        or not (
          lesson.content ? 'explanation'
          or lesson.content ? 'paragraphs'
          or lesson.content ? 'activities'
          or lesson.content ? 'starter_code'
        )
      )
  ),
  0::bigint,
  'published Python lessons in the twelve-week course must have published lesson content'
);

select is(
  (
    select count(*)
    from public.academy_lessons lesson
    join public.academy_weeks week on week.id = lesson.week_id
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'python-for-ai-machine-learning'
      and lesson.published
      and (
        select count(*)
        from public.academy_exercises exercise
        where exercise.lesson_id = lesson.id
          and exercise.published
          and exercise.status = 'published'
          and exercise.question_type in ('multiple_choice', 'true_false', 'short_answer')
      ) < 3
  ),
  0::bigint,
  'Every published Python lesson in the twelve-week course must have at least three scored practice questions'
);

select is(
  (
    select count(*)
    from public.academy_lessons lesson
    join public.academy_weeks week on week.id = lesson.week_id
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'python-for-ai-machine-learning'
      and lesson.published
      and (
        select count(*)
        from public.academy_exercises exercise
        where exercise.lesson_id = lesson.id
          and exercise.published
          and exercise.status = 'published'
          and exercise.question_type in ('multiple_choice', 'true_false', 'short_answer')
      ) < 6
  ),
  0::bigint,
  'Every published Python lesson in the twelve-week course must have at least six scored practice questions'
);

select is(
  (select count(*)
   from public.academy_exercises e
   join public.academy_lessons lesson on lesson.id = e.lesson_id
   join public.academy_weeks week on week.id = lesson.week_id
   join public.academy_courses course on course.id = week.course_id
   where course.slug = 'python-for-ai-machine-learning'
     and e.title like 'Lesson objective check %'
     and e.question_type = 'multiple_choice'
     and jsonb_array_length(e.choices) < 4),
  0::bigint,
  'objective checks have four choices');

select * from finish();
rollback;
