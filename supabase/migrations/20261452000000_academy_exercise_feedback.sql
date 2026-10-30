create or replace function public.academy_exercise_feedback(p_exercise_id uuid)
returns table (explanation text, hints text[])
language sql
stable
security definer
set search_path = public
as $$
  select e.explanation, e.hints
  from public.academy_exercises e
  where e.id = p_exercise_id
    and e.published
    and e.status = 'published'
    and (
      exists (
        select 1 from public.academy_exercise_attempts a
        where a.exercise_id = e.id and a.student_id = auth.uid() and a.passed > 0
      )
      or (
        select count(*) from public.academy_exercise_attempts a
        where a.exercise_id = e.id and a.student_id = auth.uid()
      ) >= e.attempt_limit
    );
$$;

revoke all on function public.academy_exercise_feedback(uuid) from public, anon;
grant execute on function public.academy_exercise_feedback(uuid) to authenticated;
