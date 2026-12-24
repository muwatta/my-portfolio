-- Scoped leaderboard reads and superadmin leaderboard controls.

create or replace function public.academy_leaderboard_student_is_visible(target_student_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
  with caller_profile as (
    select profile.school_id
    from public.academy_profiles profile
    where profile.id = auth.uid()
  ),
  target_profile as (
    select profile.id, profile.school_id
    from public.academy_profiles profile
    where profile.id = target_student_id
  )
  select target_profile.id is not null
    and (
      target_profile.id = auth.uid()
      or (
        (select school_id from caller_profile) is not null
        and case public.effective_leaderboard_mode(
          (select school_id from caller_profile)
        )
          when 'school' then target_profile.school_id = (select school_id from caller_profile)
          when 'region' then exists (
            select 1
            from public.academy_schools caller_school
            join public.academy_schools target_school
              on target_school.region_id = caller_school.region_id
             and caller_school.region_id is not null
            where caller_school.id = (select school_id from caller_profile)
              and target_school.id = target_profile.school_id
          )
          when 'global' then true
          else false
        end
      )
    )
  from target_profile;
$$;
revoke execute on function public.academy_leaderboard_student_is_visible(uuid) from public, anon;
grant execute on function public.academy_leaderboard_student_is_visible(uuid) to authenticated;

create or replace function public.get_leaderboard(
  p_course_id uuid default null,
  p_period text default 'weekly',
  p_limit integer default 10,
  p_cursor text default null
)
returns table (
  rank bigint, score bigint, avatar text, school_name text,
  display_name text, student_id uuid, next_cursor text
)
language plpgsql stable security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
declare
  caller_school_id uuid;
  cursor_score bigint;
  cursor_student_id uuid;
  v_period_id uuid;
  safe_limit integer := least(greatest(coalesce(p_limit, 10), 1), 100);
begin
  if p_period is not null and lower(p_period) not in ('weekly', 'week', 'all') then
    raise exception 'Period must be weekly or all.' using errcode = '22023';
  end if;
  if p_course_id is not null and not exists (
    select 1 from public.academy_courses course where course.id = p_course_id
  ) then
    raise exception 'Unknown course.' using errcode = '22023';
  end if;
  if p_cursor is not null then
    begin
      cursor_score := split_part(p_cursor, '|', 1)::bigint;
      cursor_student_id := split_part(p_cursor, '|', 2)::uuid;
    exception when others then
      raise exception 'Invalid leaderboard cursor.' using errcode = '22023';
    end;
  end if;
  caller_school_id := public.current_user_school_id();
  if lower(coalesce(p_period, 'weekly')) in ('weekly', 'week') then
    perform public.academy_ensure_active_week_period();
    select period.id into v_period_id
    from public.academy_leaderboard_periods period
    where period.status = 'active'
    order by period.starts_at desc limit 1;
  end if;

  return query
  with eligible as (
    select profile.id student_id, profile.school_id, profile.display_name,
           profile.avatar_url, school.name school_name
    from public.academy_profiles profile
    left join public.academy_schools school on school.id = profile.school_id
    where profile.role = 'student'
      and public.academy_leaderboard_student_is_visible(profile.id)
  ),
  point_totals as (
    select eligible.student_id, eligible.school_id, eligible.display_name,
           eligible.avatar_url, eligible.school_name,
           coalesce(sum(points.points), 0)::bigint score
    from eligible
    left join public.academy_leaderboard_points points
      on points.student_id = eligible.student_id
     and points.verification_status = 'verified'
     and (v_period_id is null or points.period_id = v_period_id)
     and (
       p_course_id is null
       or (points.source_type = 'assignment'
           and exists (
             select 1 from public.academy_assignments assignment
             where assignment.id = points.source_id
               and assignment.course_id = p_course_id))
       or (points.source_type = 'lesson'
           and exists (
             select 1
             from public.academy_lessons lesson
             join public.academy_weeks week on week.id = lesson.week_id
             where lesson.id = points.source_id
               and week.course_id = p_course_id))
     )
    group by eligible.student_id, eligible.school_id, eligible.display_name,
             eligible.avatar_url, eligible.school_name
  ),
  ranked as (
    select point_totals.*,
           row_number() over (
             order by point_totals.score desc, point_totals.student_id
           )::bigint rank
    from point_totals
  ),
  paged as (
    select ranked.*
    from ranked
    where p_cursor is null
       or (ranked.score, ranked.student_id) < (cursor_score, cursor_student_id)
    order by ranked.score desc, ranked.student_id
    limit safe_limit
  )
  select paged.rank, paged.score, paged.avatar_url, paged.school_name,
    case
      when paged.student_id = auth.uid()
        or paged.school_id = caller_school_id
        or caller_school_id is null
      then coalesce(nullif(btrim(paged.display_name), ''), 'Student')
      else split_part(coalesce(nullif(btrim(paged.display_name), ''), 'Student'), ' ', 1)
        || case
          when length(split_part(coalesce(nullif(btrim(paged.display_name), ''), 'Student'), ' ', 2)) > 0
          then ' ' || left(split_part(coalesce(nullif(btrim(paged.display_name), ''), 'Student'), ' ', 2), 1) || '.'
          else ''
        end
    end,
    paged.student_id,
    paged.score::text || '|' || paged.student_id::text
  from paged
  order by paged.score desc, paged.student_id;
end;
$$;
revoke execute on function public.get_leaderboard(uuid, text, integer, text) from public, anon;
grant execute on function public.get_leaderboard(uuid, text, integer, text) to authenticated;

create or replace function public.academy_leaderboard()
returns table (
  student_id uuid, display_name text, level_name text, points bigint, rank bigint
)
language sql stable security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
  select scoped.student_id, scoped.display_name, null::text,
         scoped.score, scoped.rank
  from public.get_leaderboard(null, 'all', 100, null) scoped;
$$;
revoke execute on function public.academy_leaderboard() from public, anon;
grant execute on function public.academy_leaderboard() to authenticated;

create or replace function public.academy_weekly_leaderboard(p_period_id uuid default null)
returns table (student_id uuid, display_name text, points bigint, rank bigint)
language plpgsql stable security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
begin
  if p_period_id is not null and not exists (
    select 1 from public.academy_leaderboard_periods period
    where period.id = p_period_id
  ) then
    raise exception 'Unknown leaderboard period.' using errcode = '22023';
  end if;
  perform public.academy_ensure_active_week_period();
  return query
  select scoped.student_id, scoped.display_name, scoped.score, scoped.rank
  from public.get_leaderboard(null, 'weekly', 10, null) scoped
  order by scoped.rank;
end;
$$;
revoke execute on function public.academy_weekly_leaderboard(uuid) from public, anon;
grant execute on function public.academy_weekly_leaderboard(uuid) to authenticated;

drop policy if exists academy_leaderboard_standings_read on public.academy_leaderboard_standings;
revoke all on table public.academy_leaderboard_standings from public, anon, authenticated;

drop policy if exists academy_course_reviews_read on public.academy_course_reviews;
create policy academy_course_reviews_read
  on public.academy_course_reviews for select to authenticated
  using (public.academy_leaderboard_student_is_visible(user_id));

create or replace function public.get_academy_course_reviews(p_course_id uuid)
returns table (
  id uuid, course_id uuid, user_id uuid, rating smallint, body text,
  created_at timestamptz, updated_at timestamptz, display_name text
)
language plpgsql stable security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
declare caller_school_id uuid := public.current_user_school_id();
begin
  return query
  select review.id, review.course_id, review.user_id, review.rating, review.body,
         review.created_at, review.updated_at,
         case
           when review.user_id = auth.uid()
             or profile.school_id = caller_school_id
             or caller_school_id is null
           then coalesce(nullif(btrim(profile.display_name), ''), 'Student')
           else split_part(coalesce(nullif(btrim(profile.display_name), ''), 'Student'), ' ', 1)
             || case
               when length(split_part(coalesce(nullif(btrim(profile.display_name), ''), 'Student'), ' ', 2)) > 0
               then ' ' || left(split_part(coalesce(nullif(btrim(profile.display_name), ''), 'Student'), ' ', 2), 1) || '.'
               else ''
             end
         end
  from public.academy_course_reviews review
  join public.academy_profiles profile on profile.id = review.user_id
  where review.course_id = p_course_id
    and public.academy_leaderboard_student_is_visible(review.user_id)
  order by review.updated_at desc limit 100;
end;
$$;
revoke execute on function public.get_academy_course_reviews(uuid) from public, anon;
grant execute on function public.get_academy_course_reviews(uuid) to authenticated;

create or replace function public.set_leaderboard_mode(p_scope_type text, p_school_id uuid, p_mode text)
returns bigint
language plpgsql security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
declare setting_id bigint;
begin
  if not public.is_superadmin() then raise exception 'Superadmin access required.' using errcode='42501'; end if;
  if p_scope_type not in ('platform','school') then raise exception 'Scope type must be platform or school.' using errcode='22023'; end if;
  if p_mode not in ('school','region','global') then raise exception 'Visibility mode must be school, region or global.' using errcode='22023'; end if;
  if p_scope_type='platform' and p_school_id is not null then raise exception 'Platform mode cannot target a school.' using errcode='22023'; end if;
  if p_scope_type='school' then
    if p_school_id is null then raise exception 'A school is required for a school override.' using errcode='22023'; end if;
    if not exists (select 1 from public.academy_schools school where school.id=p_school_id and school.is_active)
    then raise exception 'Unknown or inactive school.' using errcode='22023'; end if;
  end if;
  if p_scope_type='platform' then
    update public.academy_leaderboard_settings
    set visibility_mode=p_mode, updated_by=auth.uid(), updated_at=now()
    where scope_type='platform' and school_id is null
    returning id into setting_id;
  else
    insert into public.academy_leaderboard_settings(scope_type,school_id,visibility_mode,updated_by,updated_at)
    values ('school',p_school_id,p_mode,auth.uid(),now())
    on conflict (school_id) where scope_type='school'
    do update set visibility_mode=excluded.visibility_mode, updated_by=excluded.updated_by, updated_at=excluded.updated_at
    returning id into setting_id;
  end if;
  return setting_id;
end;
$$;
revoke execute on function public.set_leaderboard_mode(text,uuid,text) from public, anon;
grant execute on function public.set_leaderboard_mode(text,uuid,text) to authenticated;

create or replace function public.clear_school_override(p_school_id uuid)
returns void language plpgsql security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
begin
  if not public.is_superadmin() then raise exception 'Superadmin access required.' using errcode='42501'; end if;
  if p_school_id is null or not exists (select 1 from public.academy_schools school where school.id=p_school_id)
  then raise exception 'Unknown school.' using errcode='22023'; end if;
  delete from public.academy_leaderboard_settings
  where scope_type='school' and school_id=p_school_id;
end;
$$;
revoke execute on function public.clear_school_override(uuid) from public, anon;
grant execute on function public.clear_school_override(uuid) to authenticated;

create or replace function public.create_region(p_name text,p_code text)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
declare region_id uuid;
begin
  if not public.is_superadmin() then raise exception 'Superadmin access required.' using errcode='42501'; end if;
  if nullif(btrim(p_name),'') is null or nullif(btrim(p_code),'') is null
  then raise exception 'Region name and code are required.' using errcode='22023'; end if;
  insert into public.academy_regions(name,code)
  values (btrim(p_name),upper(btrim(p_code))) returning id into region_id;
  return region_id;
end;
$$;
revoke execute on function public.create_region(text,text) from public, anon;
grant execute on function public.create_region(text,text) to authenticated;

create or replace function public.update_region(p_region_id uuid,p_name text,p_code text,p_is_active boolean)
returns void language plpgsql security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
begin
  if not public.is_superadmin() then raise exception 'Superadmin access required.' using errcode='42501'; end if;
  if p_region_id is null or not exists (select 1 from public.academy_regions r where r.id=p_region_id)
  then raise exception 'Unknown region.' using errcode='22023'; end if;
  if nullif(btrim(p_name),'') is null or nullif(btrim(p_code),'') is null
  then raise exception 'Region name and code are required.' using errcode='22023'; end if;
  update public.academy_regions
  set name=btrim(p_name),code=upper(btrim(p_code)),
      is_active=coalesce(p_is_active,true),updated_at=now()
  where id=p_region_id;
end;
$$;
revoke execute on function public.update_region(uuid,text,text,boolean) from public, anon;
grant execute on function public.update_region(uuid,text,text,boolean) to authenticated;

create or replace function public.set_school_region(p_school_id uuid,p_region_id uuid)
returns void language plpgsql security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
begin
  if not public.is_superadmin() then raise exception 'Superadmin access required.' using errcode='42501'; end if;
  if p_school_id is null or not exists (select 1 from public.academy_schools s where s.id=p_school_id)
  then raise exception 'Unknown school.' using errcode='22023'; end if;
  if p_region_id is not null and not exists (
    select 1 from public.academy_regions r where r.id=p_region_id and r.is_active
  ) then raise exception 'Unknown or inactive region.' using errcode='22023'; end if;
  update public.academy_schools set region_id=p_region_id where id=p_school_id;
end;
$$;
revoke execute on function public.set_school_region(uuid,uuid) from public, anon;
grant execute on function public.set_school_region(uuid,uuid) to authenticated;

create or replace function public.get_leaderboard_admin_settings()
returns jsonb language sql stable security definer
set search_path = pg_catalog, public, auth, pg_temp
as $$
  select case when public.is_superadmin() then jsonb_build_object(
    'platform', coalesce((select jsonb_agg(jsonb_build_object(
      'scope_type',setting.scope_type,'visibility_mode',setting.visibility_mode,'updated_at',setting.updated_at
    )) from public.academy_leaderboard_settings setting where setting.scope_type='platform'),'[]'::jsonb),
    'schools', coalesce((select jsonb_agg(jsonb_build_object(
      'id',school.id,'name',school.name,'code',school.code,'region_id',school.region_id,
      'effective_mode',public.effective_leaderboard_mode(school.id),'override_mode',override.visibility_mode
    ) order by school.name)
    from public.academy_schools school
    left join public.academy_leaderboard_settings override
      on override.scope_type='school' and override.school_id=school.id
    where school.is_active),'[]'::jsonb),
    'regions', coalesce((select jsonb_agg(jsonb_build_object(
      'id',region.id,'name',region.name,'code',region.code,'is_active',region.is_active
    ) order by region.name) from public.academy_regions region),'[]'::jsonb),
    'unassigned_students', coalesce((select jsonb_agg(jsonb_build_object(
      'id',profile.id,'display_name',profile.display_name
    ) order by profile.display_name)
    from public.academy_profiles profile
    where profile.role='student' and profile.school_id is null),'[]'::jsonb),
    'audit', coalesce((select jsonb_agg(row_to_json(audit) order by audit.changed_at desc)
    from (
      select id,scope_type,school_id,old_visibility_mode,new_visibility_mode,changed_by,changed_at
      from public.academy_leaderboard_settings_audit
      order by changed_at desc limit 50
    ) audit),'[]'::jsonb)
  ) else jsonb_build_object('error','Superadmin access required.') end;
$$;
revoke execute on function public.get_leaderboard_admin_settings() from public, anon;
grant execute on function public.get_leaderboard_admin_settings() to authenticated;

notify pgrst, 'reload schema';
