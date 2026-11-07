-- Keep required activities in sync with published curriculum records.
-- This is intentionally idempotent so it also repairs databases where a
-- curriculum migration ran before activity backfilling was available.

insert into public.academy_lesson_activities (
  lesson_id,
  kind,
  ref_id,
  title,
  points,
  status,
  release_at,
  due_at,
  sort_order,
  required_for_completion
)
select
  exercise.lesson_id,
  'practice',
  exercise.id,
  exercise.title,
  5,
  exercise.status,
  exercise.release_at,
  exercise.due_at,
  exercise.sort_order,
  true
from public.academy_exercises exercise
join public.academy_lessons lesson on lesson.id = exercise.lesson_id
join public.academy_weeks week on week.id = lesson.week_id
join public.academy_courses course on course.id = week.course_id
where course.slug in (
    'cpp-embedded-robotics',
    'python-for-ai-machine-learning'
  )
  and course.published
  and course.is_active
  and lesson.published
  and lesson.status = 'published'
  and exercise.published
  and exercise.status = 'published'
  and exercise.question_type in ('multiple_choice', 'true_false', 'short_answer')
on conflict (lesson_id, kind, ref_id) do update
set title = excluded.title,
    points = excluded.points,
    status = excluded.status,
    release_at = excluded.release_at,
    due_at = excluded.due_at,
    sort_order = excluded.sort_order,
    required_for_completion = true;

insert into public.academy_lesson_activities (
  lesson_id,
  kind,
  ref_id,
  title,
  points,
  status,
  release_at,
  due_at,
  sort_order,
  required_for_completion
)
select
  assignment.lesson_id,
  'assignment',
  assignment.id,
  assignment.title,
  assignment.points,
  assignment.status,
  assignment.release_at,
  assignment.due_at,
  100,
  true
from public.academy_assignments assignment
join public.academy_lessons lesson on lesson.id = assignment.lesson_id
join public.academy_courses course on course.id = assignment.course_id
where course.slug in (
    'cpp-embedded-robotics',
    'python-for-ai-machine-learning'
  )
  and course.published
  and course.is_active
  and lesson.published
  and lesson.status = 'published'
  and assignment.published
  and not assignment.is_draft
  and assignment.status = 'published'
on conflict (lesson_id, kind, ref_id) do update
set title = excluded.title,
    points = excluded.points,
    status = excluded.status,
    release_at = excluded.release_at,
    due_at = excluded.due_at,
    sort_order = excluded.sort_order,
    required_for_completion = true;

do $$
declare
  missing_cpp_lessons integer;
  missing_python_lessons integer;
begin
  select count(*)
    into missing_cpp_lessons
  from public.academy_lessons lesson
  join public.academy_weeks week on week.id = lesson.week_id
  join public.academy_courses course on course.id = week.course_id
  where course.slug = 'cpp-embedded-robotics'
    and course.published
    and lesson.published
    and lesson.status = 'published'
    and nullif(btrim(coalesce(lesson.content, '')), '') is null;

  select count(*)
    into missing_python_lessons
  from public.academy_lessons lesson
  join public.academy_weeks week on week.id = lesson.week_id
  join public.academy_courses course on course.id = week.course_id
  where course.slug = 'python-for-ai-machine-learning'
    and course.published
    and lesson.published
    and lesson.status = 'published'
    and nullif(btrim(coalesce(lesson.content, '')), '') is null;

  if missing_cpp_lessons > 0 or missing_python_lessons > 0 then
    raise exception
      'Published curriculum contains % empty C++ lessons and % empty Python lessons',
      missing_cpp_lessons,
      missing_python_lessons;
  end if;
end;
$$;

notify pgrst, 'reload schema';
