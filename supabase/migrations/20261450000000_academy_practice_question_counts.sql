create or replace function public.academy_practice_question_counts(
  p_lesson_ids uuid[] default null
)
returns table (lesson_id uuid, question_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select e.lesson_id, count(*)::bigint as question_count
  from public.academy_exercises e
  where e.status = 'published'
    and e.practice_session_id is null
    and (e.release_at is null or e.release_at <= now())
    and e.question_type in ('multiple_choice', 'true_false', 'short_answer')
    and e.correct_answer is not null
    and btrim(e.correct_answer::text) <> ''
    and (
      e.question_type <> 'multiple_choice'
      or (e.choices is not null and jsonb_array_length(e.choices) >= 2)
    )
    and (p_lesson_ids is null or e.lesson_id = any(p_lesson_ids))
  group by e.lesson_id;
$$;

revoke all on function public.academy_practice_question_counts(uuid[]) from public, anon;
grant execute on function public.academy_practice_question_counts(uuid[]) to authenticated;
