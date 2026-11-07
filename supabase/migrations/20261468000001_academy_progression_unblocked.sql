-- Assignment review and closed deadlines must not create permanent lesson locks.
--
-- Students must submit assignments that are still actionable. Teacher review is
-- independent from progression, and a closed assignment past its deadline is
-- no longer an achievable prerequisite.

create or replace function public.academy_require_prior_cpp_assignments()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_course_id uuid;
  target_week_number integer;
  target_language text;
begin
  if auth.uid() is null
     or new.student_id <> auth.uid()
     or public.academy_is_teacher()
     or public.academy_is_admin()
  then
    return new;
  end if;

  select assignment.course_id, week.week_number, course.language
    into target_course_id, target_week_number, target_language
    from public.academy_assignments assignment
    join public.academy_courses course on course.id = assignment.course_id
    left join public.academy_weeks week on week.id = assignment.week_id
   where assignment.id = new.assignment_id;

  if target_language <> 'cpp' or target_week_number is null then
    return new;
  end if;

  if exists (
    select 1
      from public.academy_assignments prior
      join public.academy_weeks prior_week on prior_week.id = prior.week_id
     where prior.course_id = target_course_id
       and prior_week.week_number < target_week_number
       and prior.published
       and not prior.is_draft
       and prior.status = 'published'
       and (prior.release_at is null or prior.release_at <= now())
       and not (
         prior.due_at is not null
         and prior.due_at < now()
         and prior.late_policy = 'closed'
       )
       and not exists (
         select 1
           from public.academy_submissions submission
          where submission.assignment_id = prior.id
            and submission.student_id = new.student_id
            and submission.submitted_at is not null
       )
  ) then
    raise exception 'The previous C++ week assignment must be submitted before starting this one.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.academy_lesson_required_activities_complete(
  target_student_id uuid,
  target_lesson_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select target_student_id is not null
    and target_lesson_id is not null
    and (
      not exists (
        select 1
        from public.academy_lessons lesson
        join public.academy_weeks weeks on weeks.id = lesson.week_id
        join public.academy_courses course on course.id = weeks.course_id
        where lesson.id = target_lesson_id
          and course.slug in (
            'cpp-embedded-robotics',
            'python-for-ai-machine-learning'
          )
      )
      or exists (
        select 1
        from public.academy_lesson_progress progress
        where progress.student_id = target_student_id
          and progress.lesson_id = target_lesson_id
          and progress.completion_status = 'completed'
          and progress.completed_at is not null
      )
      or exists (
        select 1
        from public.academy_practice_sessions practice_session
        where practice_session.student_id = target_student_id
          and practice_session.lesson_id = target_lesson_id
          and practice_session.completed_at is not null
      )
    )
    and not exists (
      select 1
      from public.academy_lesson_activities activity
      where activity.lesson_id = target_lesson_id
        and activity.required_for_completion
        and activity.status = 'published'
        and (activity.release_at is null or activity.release_at <= now())
        and (
          (
            activity.kind = 'practice'
            and exists (
              select 1
              from public.academy_exercises exercise
              where exercise.id = activity.ref_id
                and exercise.published
                and exercise.status = 'published'
                and (exercise.release_at is null or exercise.release_at <= now())
            )
            and not exists (
              select 1
              from public.academy_practice_sessions practice_session
              where practice_session.student_id = target_student_id
                and practice_session.lesson_id = target_lesson_id
                and practice_session.completed_at is not null
            )
            and not exists (
              select 1
              from public.academy_exercise_attempts attempt
              where attempt.exercise_id = activity.ref_id
                and attempt.student_id = target_student_id
                and attempt.passed > 0
            )
          )
          or (
            activity.kind = 'assignment'
            and exists (
              select 1
              from public.academy_assignments assignment
              where assignment.id = activity.ref_id
                and assignment.published
                and not assignment.is_draft
                and assignment.status = 'published'
                and (assignment.release_at is null or assignment.release_at <= now())
                and not (
                  assignment.due_at is not null
                  and assignment.due_at < now()
                  and assignment.late_policy = 'closed'
                )
            )
            and not exists (
              select 1
              from public.academy_submissions submission
              where submission.assignment_id = activity.ref_id
                and submission.student_id = target_student_id
                and submission.submitted_at is not null
            )
          )
        )
    );
$$;

revoke execute on function public.academy_lesson_required_activities_complete(uuid, uuid)
  from public, anon, authenticated;

notify pgrst, 'reload schema';
