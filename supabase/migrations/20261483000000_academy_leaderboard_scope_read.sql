create or replace function public.get_my_leaderboard_scope()
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
  with profile_row as (
    select profile.school_id
    from public.academy_profiles profile
    where profile.id = auth.uid()
  ),
  school_row as (
    select school.id, school.name, school.region_id
    from public.academy_schools school
    join profile_row profile on profile.school_id = school.id
  )
  select case
    when (select school_id from profile_row) is null
      then jsonb_build_object(
        'mode', 'school',
        'label', 'Your school',
        'name', 'No school assigned'
      )
    when public.effective_leaderboard_mode(
      (select school_id from profile_row)
    ) = 'region'
      and exists (
        select 1
        from school_row
        where school_row.region_id is not null
      )
      then jsonb_build_object(
        'mode', 'region',
        'label', 'Your region',
        'name', coalesce((
          select region.name
          from school_row
          join public.academy_regions region
            on region.id = school_row.region_id
        ), 'Region')
      )
    when public.effective_leaderboard_mode(
      (select school_id from profile_row)
    ) = 'global'
      then jsonb_build_object(
        'mode', 'global',
        'label', 'All schools',
        'name', 'All schools'
      )
    else jsonb_build_object(
      'mode', 'school',
      'label', 'Your school',
      'name', coalesce((select name from school_row), 'School')
    )
  end;
$$;

revoke execute on function public.get_my_leaderboard_scope()
  from public, anon;
grant execute on function public.get_my_leaderboard_scope()
  to authenticated;

notify pgrst, 'reload schema';
