-- Add three lesson-specific checks to the three prepared concept questions
-- already available for each Python lesson. The added checks are built from
-- that lesson's own objective and goal; distractors come from other lessons.
-- The practice generator then selects up to five unseen questions from six.

with lesson_context as (
  select
    lesson.id as lesson_id,
    lesson.title as lesson_title,
    lesson.objectives,
    coalesce(
      nullif(lesson.objectives[1], ''),
      lesson.title
    ) as primary_objective,
    coalesce(
      nullif(lesson.content ->> 'goal', ''),
      nullif(lesson.objectives[1], ''),
      lesson.title
    ) as lesson_goal,
    course.id as course_id,
    weeks.id as week_id,
    weeks.week_number,
    lesson.lesson_number
  from public.academy_lessons lesson
  join public.academy_weeks weeks on weeks.id = lesson.week_id
  join public.academy_courses course on course.id = weeks.course_id
  where course.slug = 'python-for-ai-machine-learning'
    and course.published
    and lesson.published
    and lesson.status = 'published'
),
lesson_choices as (
  select
    context.*,
    array_prepend(
      context.primary_objective,
      array(
        select distinct candidate.objective
        from public.academy_lessons other
        join public.academy_weeks other_week
          on other_week.id = other.week_id
        cross join lateral unnest(other.objectives) as candidate(objective)
        where other_week.course_id = context.course_id
          and other.id <> context.lesson_id
          and other.published
          and other.status = 'published'
          and nullif(candidate.objective, '') is not null
          and candidate.objective <> context.primary_objective
        order by candidate.objective
        limit 3
      )
    ) as objective_choices,
    array_prepend(
      context.lesson_goal,
      array(
        select distinct coalesce(
          nullif(other.content ->> 'goal', ''),
          nullif(other.objectives[1], ''),
          other.title
        ) as goal
        from public.academy_lessons other
        join public.academy_weeks other_week
          on other_week.id = other.week_id
        where other_week.course_id = context.course_id
          and other.id <> context.lesson_id
          and other.published
          and other.status = 'published'
          and coalesce(
            nullif(other.content ->> 'goal', ''),
            nullif(other.objectives[1], ''),
            other.title
          ) <> context.lesson_goal
        order by goal
        limit 3
      )
    ) as goal_choices,
    (
      select coalesce(
        nullif(other.content ->> 'goal', ''),
        nullif(other.objectives[1], ''),
        other.title
      )
      from public.academy_lessons other
      join public.academy_weeks other_week
        on other_week.id = other.week_id
      where other_week.course_id = context.course_id
        and other.id <> context.lesson_id
        and other.published
        and other.status = 'published'
        and coalesce(
          nullif(other.content ->> 'goal', ''),
          nullif(other.objectives[1], ''),
          other.title
        ) <> context.lesson_goal
      order by abs(
        other_week.week_number - context.week_number
      ), abs(other.lesson_number - context.lesson_number)
      limit 1
    ) as another_lesson_goal
  from lesson_context context
),
lesson_questions as (
  select
    context.lesson_id,
    question.question_number,
    question.title,
    question.instructions,
    question.question_type,
    question.choices,
    question.correct_answer,
    question.explanation
  from lesson_choices context
  cross join lateral (
    values
      (
        1,
        'Lesson check: objective',
        format(
          'Which statement matches a learning objective for "%s"?',
          context.lesson_title
        ),
        'multiple_choice',
        to_jsonb(context.objective_choices),
        context.primary_objective,
        'This option is taken from this lesson''s published learning objectives.'
      ),
      (
        2,
        'Lesson check: goal',
        format(
          'Which statement best describes the goal of "%s"?',
          context.lesson_title
        ),
        'multiple_choice',
        to_jsonb(context.goal_choices),
        context.lesson_goal,
        'This is the goal supplied with this lesson''s content.'
      ),
      (
        3,
        'Lesson check: compare goals',
        format(
          'True or false: the goal of "%s" is "%s".',
          context.lesson_title,
          context.another_lesson_goal
        ),
        'true_false',
        '["true", "false"]'::jsonb,
        'false',
        'That goal belongs to a different lesson in the Python course.'
      )
  ) as question(
    question_number, title, instructions, question_type, choices,
    correct_answer, explanation
  )
  where context.another_lesson_goal is not null
)
insert into public.academy_exercises (
  lesson_id,
  title,
  instructions,
  starter_code,
  difficulty,
  expected_concepts,
  hints,
  explanation,
  question_type,
  choices,
  correct_answer,
  attempt_limit,
  published,
  status,
  sort_order
)
select
  question.lesson_id,
  format('Lesson objective check %s: %s', question.question_number, question.title),
  question.instructions,
  '',
  'beginner',
  array['lesson objectives', 'lesson comprehension'],
  array[
    'Review the objectives and goal shown with this lesson.',
    'Compare the wording with this lesson rather than another lesson in the course.'
  ],
  question.explanation,
  question.question_type,
  question.choices,
  question.correct_answer,
  3,
  true,
  'published',
  900 + question.question_number
from lesson_questions question
where not exists (
  select 1
  from public.academy_exercises existing
  where existing.lesson_id = question.lesson_id
    and existing.title = format(
      'Lesson objective check %s: %s',
      question.question_number,
      question.title
    )
);

insert into public.academy_lesson_activities (
  lesson_id,
  kind,
  ref_id,
  title,
  points,
  status,
  sort_order,
  required_for_completion
)
select
  exercise.lesson_id,
  'practice',
  exercise.id,
  exercise.title,
  5,
  'published',
  exercise.sort_order,
  true
from public.academy_exercises exercise
join public.academy_lessons lesson on lesson.id = exercise.lesson_id
join public.academy_weeks weeks on weeks.id = lesson.week_id
join public.academy_courses course on course.id = weeks.course_id
where course.slug = 'python-for-ai-machine-learning'
  and course.published
  and lesson.published
  and lesson.status = 'published'
  and exercise.published
  and exercise.status = 'published'
  and exercise.title like 'Lesson objective check %'
on conflict (lesson_id, kind, ref_id) do update
set title = excluded.title,
    points = excluded.points,
    status = excluded.status,
    sort_order = excluded.sort_order,
    required_for_completion = true;

do $$
begin
  if exists (
    select lesson.id
    from public.academy_lessons lesson
    join public.academy_weeks weeks on weeks.id = lesson.week_id
    join public.academy_courses course on course.id = weeks.course_id
    where course.slug = 'python-for-ai-machine-learning'
      and course.published
      and lesson.published
      and lesson.status = 'published'
      and (
        select count(*)
        from public.academy_exercises exercise
        where exercise.lesson_id = lesson.id
          and exercise.published
          and exercise.status = 'published'
          and exercise.question_type in (
            'multiple_choice',
            'true_false',
            'short_answer'
          )
      ) < 6
  ) then
    raise exception 'Every published Python lesson must have six scored practice questions.';
  end if;

  if exists (
    select exercise.id
    from public.academy_exercises exercise
    join public.academy_lessons lesson on lesson.id = exercise.lesson_id
    join public.academy_weeks weeks on weeks.id = lesson.week_id
    join public.academy_courses course on course.id = weeks.course_id
    where course.slug = 'python-for-ai-machine-learning'
      and exercise.title like 'Lesson objective check %'
      and exercise.question_type = 'multiple_choice'
      and jsonb_array_length(exercise.choices) < 4
  ) then
    raise exception 'Lesson objective checks must have four answer choices.';
  end if;
end;
$$;

notify pgrst, 'reload schema';
