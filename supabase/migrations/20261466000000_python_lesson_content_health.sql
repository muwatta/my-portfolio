-- Keep every published Python lesson navigable and non-empty.
--
-- The content editor can publish a row before content is saved. Repair those
-- rows from their existing title/objectives, then keep the student UI honest if
-- a future malformed row still gets through.
update public.academy_courses
set duration_weeks = 12,
    published = true,
    updated_at = now()
where slug = 'python-for-ai-machine-learning';

update public.academy_weeks
set published = true
where course_id = (
  select id
  from public.academy_courses
  where slug = 'python-for-ai-machine-learning'
)
and week_number between 1 and 12;

update public.academy_lessons lesson
set
  published = true,
  content = jsonb_build_object(
    'explanation',
      'In this lesson, you will practise ' ||
      coalesce(nullif(array_to_string(lesson.objectives, ', '), ''), lesson.title) || '.',
    'activities',
      jsonb_build_array(
        'Read the lesson objectives and explain the main idea in your own words.',
        'Write and run a small example connected to ' || lesson.title || '.',
        'Record one question or discovery to discuss with your teacher.'
      ),
    'skills', to_jsonb(coalesce(lesson.objectives, array[]::text[])),
    'project', 'Build a small, working example that demonstrates ' || lesson.title || '.'
  )
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
where lesson.week_id = week.id
  and course.slug = 'python-for-ai-machine-learning'
  and week.week_number between 1 and 12
  and (
    lesson.content is null
    or lesson.content = '{}'::jsonb
    or not (
      lesson.content ? 'explanation'
      or lesson.content ? 'paragraphs'
      or lesson.content ? 'activities'
      or lesson.content ? 'starter_code'
      or lesson.content ? 'connection'
      or lesson.content ? 'project'
      or lesson.content ? 'challenge'
      or lesson.content ? 'reflection'
      or lesson.content ? 'skills'
      or lesson.content ? 'weekly_plan'
      or lesson.content ? 'hints'
    )
  );

-- A published Python course must expose all twelve weeks to the lesson list.
do $$
begin
  if (
    select count(*)
    from public.academy_weeks week
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'python-for-ai-machine-learning'
      and week.published
      and week.week_number between 1 and 12
  ) <> 12 then
    raise exception 'Python course must have twelve published weeks';
  end if;
end;
$$;

notify pgrst, 'reload schema';
