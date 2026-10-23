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
   where ranked.rank <= 10 or public.academy_is_admin()
   order by ranked.rank;
end;
$$;

revoke execute on function public.academy_weekly_leaderboard(uuid)
  from public, anon;
grant execute on function public.academy_weekly_leaderboard(uuid)
  to authenticated;

create or replace function public.academy_student_weekly_points(
  p_student_id uuid default auth.uid()
)
returns table (
  period_id uuid,
  period_code text,
  starts_at timestamptz,
  status text,
  points bigint
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_student_id is null then
    p_student_id := auth.uid();
  end if;

  if p_student_id is null
    or (
      p_student_id <> auth.uid()
      and not public.academy_is_admin()
    )
  then
    raise exception 'Not authorized to view these points'
      using errcode = '42501';
  end if;

  perform public.academy_ensure_active_week_period();

  return query
  select
    period.id,
    period.period_code,
    period.starts_at,
    period.status,
    coalesce(sum(points.points), 0)::bigint
  from public.academy_leaderboard_periods period
  left join public.academy_leaderboard_points points
    on points.period_id = period.id
   and points.student_id = p_student_id
   and points.verification_status = 'verified'
  where period.status = 'active'
     or points.id is not null
  group by period.id, period.period_code, period.starts_at, period.status
  order by period.starts_at desc;
end;
$$;

revoke execute on function public.academy_student_weekly_points(uuid)
  from public, anon;
grant execute on function public.academy_student_weekly_points(uuid)
  to authenticated;

notify pgrst, 'reload schema';
