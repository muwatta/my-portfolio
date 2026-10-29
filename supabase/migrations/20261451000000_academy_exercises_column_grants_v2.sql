revoke select on public.academy_exercises from anon, authenticated;

grant select (
  id,
  lesson_id,
  title,
  instructions,
  starter_code,
  difficulty,
  question_type,
  choices,
  attempt_limit,
  practice_question_number,
  published,
  status,
  release_at,
  practice_session_id
) on public.academy_exercises to authenticated;
