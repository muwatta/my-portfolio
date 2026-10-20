create table if not exists public.academy_student_requests (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references auth.users(id) on delete cascade,
  school_id uuid not null references public.academy_schools(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 120),
  email text not null check (char_length(email) <= 254),
  course_id uuid references public.academy_courses(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'approved', 'rejected')),
  student_id uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check (email = lower(btrim(email))),
  check (
    email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  )
);

create index if not exists academy_student_requests_school_created_idx
  on public.academy_student_requests (school_id, created_at desc);
create unique index if not exists academy_student_requests_pending_email_idx
  on public.academy_student_requests (lower(email))
  where status in ('pending', 'processing');

alter table public.academy_student_requests enable row level security;
revoke all on public.academy_student_requests from public, anon, authenticated;

create or replace function public.academy_request_school_student(
  target_display_name text,
  target_email text,
  target_course_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  assigned_school_id uuid;
  request_id uuid;
  normalized_name text := btrim(coalesce(target_display_name, ''));
  normalized_email text := lower(btrim(coalesce(target_email, '')));
begin
  if auth.uid() is null or not public.academy_is_school_admin() then
    raise exception 'School administrator access required' using errcode = '42501';
  end if;

  select school_admin.school_id
    into assigned_school_id
    from public.academy_school_admins school_admin
    join public.academy_schools school
      on school.id = school_admin.school_id
     and school.is_active
   where school_admin.user_id = auth.uid();

  if assigned_school_id is null then
    raise exception 'No active school is assigned to this account';
  end if;
  if normalized_name = '' or char_length(normalized_name) > 120 then
    raise exception 'Student name must be between 1 and 120 characters';
  end if;
  if char_length(normalized_email) > 254
     or normalized_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  then
    raise exception 'A valid student email address is required';
  end if;
  if exists (
    select 1
      from public.academy_profiles profile
     where lower(profile.email) = normalized_email
  ) then
    raise exception 'An Academy account already uses that email address';
  end if;
  if exists (
    select 1
      from public.academy_student_requests request
     where lower(request.email) = normalized_email
       and request.status in ('pending', 'processing')
  ) then
    raise exception 'A request for that email is already awaiting review';
  end if;
  if target_course_id is not null and not exists (
    select 1 from public.academy_courses course
     where course.id = target_course_id and course.is_active
  ) then
    raise exception 'Choose an active course or leave the student unassigned';
  end if;

  insert into public.academy_student_requests (
    submitted_by, school_id, display_name, email, course_id
  ) values (
    auth.uid(), assigned_school_id, normalized_name, normalized_email,
    target_course_id
  )
  returning id into request_id;

  return request_id;
end;
$$;

revoke execute on function public.academy_request_school_student(text, text, uuid)
  from public, anon;
grant execute on function public.academy_request_school_student(text, text, uuid)
  to authenticated;

create or replace function public.academy_school_admin_student_requests()
returns table (
  request_id uuid,
  display_name text,
  email text,
  course_id uuid,
  course_title text,
  status text,
  review_note text,
  created_at timestamptz,
  reviewed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  assigned_school_id uuid;
begin
  if auth.uid() is null or not public.academy_is_school_admin() then
    raise exception 'School administrator access required' using errcode = '42501';
  end if;

  select school_id
    into assigned_school_id
    from public.academy_school_admins
   where user_id = auth.uid();

  return query
    select request.id,
           request.display_name,
           request.email,
           request.course_id,
           course.title,
           request.status,
           request.review_note,
           request.created_at,
           request.reviewed_at
      from public.academy_student_requests request
      left join public.academy_courses course on course.id = request.course_id
     where request.school_id = assigned_school_id
       and request.submitted_by = auth.uid()
     order by request.created_at desc
     limit 20;
end;
$$;

revoke execute on function public.academy_school_admin_student_requests()
  from public, anon;
grant execute on function public.academy_school_admin_student_requests()
  to authenticated;

notify pgrst, 'reload schema';
