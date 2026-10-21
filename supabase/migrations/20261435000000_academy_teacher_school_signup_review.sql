create table if not exists public.academy_teacher_schools (
  user_id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid not null references public.academy_schools(id) on delete cascade,
  assigned_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create index if not exists academy_teacher_schools_school_idx
  on public.academy_teacher_schools (school_id);

alter table public.academy_teacher_schools enable row level security;
revoke all on public.academy_teacher_schools from public, anon, authenticated;
grant select on public.academy_teacher_schools to authenticated;

create policy academy_teacher_schools_read
  on public.academy_teacher_schools
  for select to authenticated
  using (user_id = auth.uid() or public.academy_is_admin());

create or replace function public.academy_teacher_signup_school_id()
returns uuid
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select assignment.school_id
    from public.academy_teacher_schools assignment
    join public.academy_profiles profile
      on profile.id = assignment.user_id
     and profile.role = 'teacher'
    join public.academy_schools school
      on school.id = assignment.school_id
     and school.is_active
   where assignment.user_id = auth.uid();
$$;

revoke execute on function public.academy_teacher_signup_school_id()
  from public, anon;
grant execute on function public.academy_teacher_signup_school_id()
  to authenticated;

create or replace function public.academy_set_teacher_signup_school(
  target_teacher_id uuid,
  target_school_id uuid default null
)
returns public.academy_teacher_schools
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  assignment public.academy_teacher_schools;
begin
  if not public.academy_is_admin() then
    raise exception 'Primary administrator access required'
      using errcode = '42501';
  end if;
  if target_teacher_id is null then
    raise exception 'A teacher account is required';
  end if;
  if not exists (
    select 1
      from public.academy_profiles
     where id = target_teacher_id
       and role = 'teacher'
  ) then
    raise exception 'Choose an account with the teacher role';
  end if;

  if target_school_id is null then
    delete from public.academy_teacher_schools
     where user_id = target_teacher_id
    returning * into assignment;
    return assignment;
  end if;

  if not exists (
    select 1
      from public.academy_schools
     where id = target_school_id
       and is_active
  ) then
    raise exception 'Choose an active school';
  end if;

  insert into public.academy_teacher_schools (
    user_id, school_id, assigned_by
  ) values (
    target_teacher_id, target_school_id, auth.uid()
  )
  on conflict (user_id) do update
    set school_id = excluded.school_id,
        assigned_by = excluded.assigned_by,
        created_at = now()
  returning * into assignment;

  return assignment;
end;
$$;

revoke execute on function public.academy_set_teacher_signup_school(uuid, uuid)
  from public, anon;
grant execute on function public.academy_set_teacher_signup_school(uuid, uuid)
  to authenticated;

create or replace function public.academy_set_user_role(
  target_user_id uuid,
  target_role public.academy_role
)
returns public.academy_profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_profile public.academy_profiles;
begin
  if not public.academy_is_admin() then
    raise exception 'Academy administrator access required';
  end if;

  update public.academy_profiles
     set role = target_role,
         updated_at = now()
   where id = target_user_id
  returning * into updated_profile;

  if updated_profile.id is null then
    raise exception 'Academy profile not found';
  end if;

  if target_role <> 'teacher' then
    delete from public.academy_teacher_schools
     where user_id = target_user_id;
  end if;

  return updated_profile;
end;
$$;

revoke execute on function public.academy_set_user_role(uuid, public.academy_role)
  from public, anon;
grant execute on function public.academy_set_user_role(uuid, public.academy_role)
  to authenticated;

notify pgrst, 'reload schema';
