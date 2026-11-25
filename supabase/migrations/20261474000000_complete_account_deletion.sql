create table if not exists public.academy_account_deletion_jobs (
  target_user_id uuid primary key,
  status text not null check (status in ('in_progress', 'failed', 'completed')),
  stage text not null default 'requested'
    check (stage in (
      'requested',
      'storage_pending',
      'storage_failed',
      'database_pending',
      'database_failed',
      'auth_pending',
      'auth_failed',
      'completed'
    )),
  failure_reason text,
  requested_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.academy_account_deletion_jobs enable row level security;
revoke all on public.academy_account_deletion_jobs from public, anon, authenticated;
grant select on public.academy_account_deletion_jobs to service_role;

create or replace function public.academy_mark_account_deletion_in_progress(
  p_target_user_id uuid,
  p_stage text default 'requested'
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  request_role text := coalesce(auth.jwt()->>'role', '');
begin
  if p_target_user_id is null then
    raise exception 'A target account is required.';
  end if;

  if request_role <> 'service_role' then
    raise exception 'Account deletion state changes require server authorization.';
  end if;
  if p_stage not in (
    'requested', 'storage_pending', 'storage_failed',
    'database_pending', 'database_failed',
    'auth_pending', 'auth_failed'
  ) then
    raise exception 'Invalid account deletion stage.';
  end if;

  insert into public.academy_account_deletion_jobs (
    target_user_id,
    status,
    stage,
    updated_at
  )
  values (
    p_target_user_id,
    'in_progress',
    p_stage,
    now()
  )
  on conflict (target_user_id) do update
    set status = 'in_progress',
        stage = p_stage,
        failure_reason = null,
        completed_at = null,
        updated_at = now();
end;
$$;

revoke all on function public.academy_mark_account_deletion_in_progress(uuid, text)
  from public, anon, authenticated;
grant execute on function public.academy_mark_account_deletion_in_progress(uuid, text)
  to service_role;

create or replace function public.academy_delete_account_data(
  p_target_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  request_role text := coalesce(auth.jwt()->>'role', '');
begin
  if p_target_user_id is null then
    raise exception 'A target account is required.';
  end if;

  if request_role <> 'service_role' then
    raise exception 'Account cleanup requires server authorization.';
  end if;

  if p_target_user_id = public.academy_primary_admin_id() then
    raise exception 'The primary administrator account cannot be deleted.';
  end if;

  update public.academy_registration_codes
    set status = 'available',
        claimed_by = null,
        claimed_at = null,
        updated_at = now()
  where claimed_by = p_target_user_id;

  delete from public.academy_registration_audit
  where actor_id = p_target_user_id or student_id = p_target_user_id;

  delete from public.academy_student_requests
  where student_id = p_target_user_id;

  update public.academy_student_requests
    set reviewed_by = null
  where reviewed_by = p_target_user_id;

  delete from public.academy_enrollments where student_id = p_target_user_id;
  delete from public.academy_lesson_progress where student_id = p_target_user_id;
  delete from public.academy_project_progress where student_id = p_target_user_id;
  delete from public.academy_submissions where student_id = p_target_user_id;
  delete from public.academy_exercise_attempts where student_id = p_target_user_id;
  delete from public.academy_notifications where user_id = p_target_user_id;
  delete from public.academy_practice_sessions where student_id = p_target_user_id;
  delete from public.academy_exam_attempts where student_id = p_target_user_id;
  delete from public.academy_learning_sessions where student_id = p_target_user_id;
  delete from public.academy_activity_feed where actor_id = p_target_user_id;
  delete from public.academy_live_attendance where student_id = p_target_user_id;
  delete from public.academy_live_messages where sender_id = p_target_user_id;
  delete from public.academy_course_reviews where user_id = p_target_user_id;
  delete from public.academy_course_capstone_submissions where student_id = p_target_user_id;
  delete from public.academy_certificates where student_id = p_target_user_id;
  delete from public.academy_leaderboard_points where student_id = p_target_user_id;
  delete from public.academy_leaderboard_standings where student_id = p_target_user_id;
  delete from public.academy_student_badges where student_id = p_target_user_id;
  delete from public.academy_school_admins where user_id = p_target_user_id;
  delete from public.academy_graders where user_id = p_target_user_id;
  delete from public.academy_teacher_schools where user_id = p_target_user_id;
  delete from public.academy_staff_accounts where user_id = p_target_user_id;
  delete from public.academy_admins where user_id = p_target_user_id;
  delete from public.academy_assignment_targets where student_id = p_target_user_id;
  delete from public.academy_class_members where student_id = p_target_user_id;

  if to_regclass('public.academy_direct_messages') is not null then
    delete from public.academy_direct_messages
    where sender_id = p_target_user_id or recipient_id = p_target_user_id;
  end if;

  if to_regclass('public.academy_exam_events') is not null then
    delete from public.academy_exam_events
    where actor_id = p_target_user_id or student_id = p_target_user_id;
  end if;

  delete from public.academy_profiles
  where id = p_target_user_id;

  return true;
end;
$$;

revoke all on function public.academy_delete_account_data(uuid)
  from public, anon, authenticated;
grant execute on function public.academy_delete_account_data(uuid)
  to service_role;

create or replace function public.academy_mark_account_deletion_result(
  p_target_user_id uuid,
  p_status text,
  p_stage text default null,
  p_failure_reason text default null
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  request_role text := coalesce(auth.jwt()->>'role', '');
begin
  if p_status not in ('failed', 'completed') then
    raise exception 'Invalid deletion status.';
  end if;
  if request_role <> 'service_role' then
    raise exception 'Deletion completion requires server authorization.';
  end if;

  update public.academy_account_deletion_jobs
    set status = p_status,
        stage = case
          when p_status = 'completed' then 'completed'
          when p_stage in ('storage_failed', 'database_failed', 'auth_failed') then p_stage
          else stage
        end,
        failure_reason = left(coalesce(p_failure_reason, ''), 500),
        completed_at = case when p_status = 'completed' then now() else null end,
        updated_at = now()
  where target_user_id = p_target_user_id;
end;
$$;

revoke all on function public.academy_mark_account_deletion_result(uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.academy_mark_account_deletion_result(uuid, text, text, text)
  to service_role;

create or replace function public.academy_account_deletion_is_blocking(
  p_target_user_id uuid
)
returns boolean
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if p_target_user_id is null
     or (auth.uid() is distinct from p_target_user_id
         and not public.academy_is_admin()) then
    return false;
  end if;
  return exists (
    select 1
    from public.academy_account_deletion_jobs
    where target_user_id = p_target_user_id
      and status <> 'completed'
  );
end;
$$;

revoke all on function public.academy_account_deletion_is_blocking(uuid)
  from public, anon;
grant execute on function public.academy_account_deletion_is_blocking(uuid)
  to authenticated, service_role;
