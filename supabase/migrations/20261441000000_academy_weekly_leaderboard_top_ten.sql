create or replace function public.academy_weekly_leaderboard(
  p_period_id uuid default null
)
returns table (
  student_id uuid,
  display_name text,
  points bigint,
  rank bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_period_id uuid := p_period_id;
begin
  if v_period_id is null then
    perform public.academy_ensure_active_week_period();
    select period.id
      into v_period_id
      from public.academy_leaderboard_periods period
     where period.status = 'active'
     order by period.starts_at desc
     limit 1;
  end if;

  return query
  with standings as (
    select
      points.student_id,
      profiles.display_name,
      sum(points.points)::bigint as points
    from public.academy_leaderboard_points points
    join public.academy_profiles profiles on profiles.id = points.student_id
    where points.verification_status = 'verified'
      and points.period_id = v_period_id
      and profiles.role = 'student'
    group by points.student_id, profiles.display_name
  ),
  ranked as (
    select
      standings.student_id,
      standings.display_name,
      standings.points,
      row_number() over (
        order by standings.points desc, standings.student_id
      )::bigint as rank
    from standings
  )
  select ranked.student_id, ranked.display_name, ranked.points, ranked.rank
    from ranked
   where ranked.rank <= 10
   order by ranked.rank;
end;
$$;

revoke execute on function public.academy_weekly_leaderboard(uuid)
  from public, anon;
grant execute on function public.academy_weekly_leaderboard(uuid)
  to authenticated;

notify pgrst, 'reload schema';
