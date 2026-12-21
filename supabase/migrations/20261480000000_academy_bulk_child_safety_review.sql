create table if not exists public.academy_child_social_settings_audit (
  id bigint generated always as identity primary key,
  batch_id uuid not null,
  school_id uuid not null,
  student_id uuid not null,
  changed_by uuid not null,
  changed_at timestamptz not null default now(),
  previous_age_status text not null
    check (previous_age_status in ('unreviewed', 'under_13', '13_or_older')),
  previous_guardian_consent_verified_at timestamptz,
  previous_guardian_consent_verified_by uuid,
  previous_direct_messages_enabled boolean not null,
  previous_live_rooms_enabled boolean not null,
  previous_voice_notes_enabled boolean not null,
  previous_safety_reminder_acknowledged_at timestamptz,
  new_age_status text not null
    check (new_age_status in ('unreviewed', 'under_13', '13_or_older'))
);

create index if not exists academy_child_social_settings_audit_batch_idx
  on public.academy_child_social_settings_audit (batch_id);
create index if not exists academy_child_social_settings_audit_student_idx
  on public.academy_child_social_settings_audit (student_id, changed_at desc);

alter table public.academy_child_social_settings_audit enable row level security;
revoke all on public.academy_child_social_settings_audit from anon, authenticated;

create or replace function public.academy_school_child_safety_summary(
  target_school_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  review_summary jsonb;
begin
  if auth.uid() is null
     or (
       not public.academy_is_admin()
       and not public.academy_is_school_admin()
     )
  then
    raise exception 'School administrator access required.'
      using errcode = '42501';
  end if;

  if target_school_id is null
     or not exists (
       select 1
         from public.academy_schools school
        where school.id = target_school_id
     )
  then
    raise exception 'Choose a valid school.'
      using errcode = '22023';
  end if;

  if not public.academy_is_admin()
     and not exists (
       select 1
         from public.academy_school_admins school_admin
        where school_admin.user_id = auth.uid()
          and school_admin.school_id = target_school_id
     )
  then
    raise exception 'You cannot review students outside your assigned school.'
      using errcode = '42501';
  end if;

  select jsonb_build_object(
    'unreviewed_count',
    count(*) filter (
      where coalesce(settings.age_status, 'unreviewed') = 'unreviewed'
    )::integer,
    'students',
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'student_id', student.id,
          'age_status', coalesce(settings.age_status, 'unreviewed')
        )
        order by student.display_name, student.id
      ),
      '[]'::jsonb
    )
  )
    into review_summary
    from public.academy_profiles student
    left join public.academy_child_social_settings settings
      on settings.student_id = student.id
   where student.role = 'student'
     and student.school_id = target_school_id;

  return review_summary;
end;
$$;

revoke execute on function public.academy_school_child_safety_summary(uuid)
  from public, anon;
grant execute on function public.academy_school_child_safety_summary(uuid)
  to authenticated;

create or replace function public.academy_bulk_review_child_social_settings(
  target_school_id uuid,
  target_student_ids uuid[],
  target_age_status text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  batch_id uuid := gen_random_uuid();
  requested_student_id uuid;
  student_role public.academy_role;
  student_school_id uuid;
  previous_settings public.academy_child_social_settings%rowtype;
  previous_age_status text;
  rejected_ids uuid[] := '{}'::uuid[];
  updated_count integer := 0;
begin
  if auth.uid() is null
     or (
       not public.academy_is_admin()
       and not public.academy_is_school_admin()
     )
  then
    raise exception 'School administrator access required.'
      using errcode = '42501';
  end if;

  if target_school_id is null
     or not exists (
       select 1
         from public.academy_schools school
        where school.id = target_school_id
     )
  then
    raise exception 'Choose a valid school.'
      using errcode = '22023';
  end if;

  if not public.academy_is_admin()
     and not exists (
       select 1
         from public.academy_school_admins school_admin
        where school_admin.user_id = auth.uid()
          and school_admin.school_id = target_school_id
     )
  then
    raise exception 'You cannot review students outside your assigned school.'
      using errcode = '42501';
  end if;

  if target_age_status is null
     or target_age_status not in ('unreviewed', 'under_13', '13_or_older')
  then
    raise exception 'Choose an age group explicitly.'
      using errcode = '22023';
  end if;

  if target_student_ids is null
     or cardinality(target_student_ids) = 0
     or cardinality(target_student_ids) > 500
     or array_position(target_student_ids, null) is not null
  then
    raise exception 'Choose between 1 and 500 valid students.'
      using errcode = '22023';
  end if;

  for requested_student_id in
    select distinct requested.student_id
      from unnest(target_student_ids) as requested(student_id)
     order by requested.student_id
  loop
    select student.role, student.school_id
      into student_role, student_school_id
      from public.academy_profiles student
     where student.id = requested_student_id
     for update;

    if not found
       or student_role is distinct from 'student'
       or student_school_id is distinct from target_school_id
       or (
         not public.academy_is_admin()
         and not public.academy_school_admin_can_manage_student(
           requested_student_id
         )
       )
    then
      rejected_ids := array_append(rejected_ids, requested_student_id);
      continue;
    end if;

    select settings.*
      into previous_settings
      from public.academy_child_social_settings settings
     where settings.student_id = requested_student_id
     for update;
    previous_age_status := coalesce(
      previous_settings.age_status,
      'unreviewed'
    );

    if target_age_status <> 'unreviewed'
       and previous_age_status <> 'unreviewed'
    then
      rejected_ids := array_append(rejected_ids, requested_student_id);
      continue;
    end if;

    insert into public.academy_child_social_settings_audit (
      batch_id,
      school_id,
      student_id,
      changed_by,
      previous_age_status,
      previous_guardian_consent_verified_at,
      previous_guardian_consent_verified_by,
      previous_direct_messages_enabled,
      previous_live_rooms_enabled,
      previous_voice_notes_enabled,
      previous_safety_reminder_acknowledged_at,
      new_age_status
    )
    values (
      batch_id,
      target_school_id,
      requested_student_id,
      auth.uid(),
      previous_age_status,
      coalesce(previous_settings.guardian_consent_verified_at, null),
      coalesce(previous_settings.guardian_consent_verified_by, null),
      coalesce(previous_settings.direct_messages_enabled, false),
      coalesce(previous_settings.live_rooms_enabled, false),
      coalesce(previous_settings.voice_notes_enabled, false),
      coalesce(previous_settings.safety_reminder_acknowledged_at, null),
      target_age_status
    );

    insert into public.academy_child_social_settings (
      student_id,
      age_status,
      guardian_consent_verified_at,
      guardian_consent_verified_by,
      direct_messages_enabled,
      live_rooms_enabled,
      voice_notes_enabled,
      safety_reminder_acknowledged_at,
      updated_at
    )
    values (
      requested_student_id,
      target_age_status,
      null,
      null,
      false,
      false,
      false,
      null,
      now()
    )
    on conflict (student_id) do update
      set age_status = excluded.age_status,
          guardian_consent_verified_at =
            excluded.guardian_consent_verified_at,
          guardian_consent_verified_by =
            excluded.guardian_consent_verified_by,
          direct_messages_enabled = excluded.direct_messages_enabled,
          live_rooms_enabled = excluded.live_rooms_enabled,
          voice_notes_enabled = excluded.voice_notes_enabled,
          safety_reminder_acknowledged_at =
            excluded.safety_reminder_acknowledged_at,
          updated_at = excluded.updated_at;

    updated_count := updated_count + 1;
  end loop;

  return jsonb_build_object(
    'batch_id', batch_id,
    'updated_count', updated_count,
    'rejected_ids', to_jsonb(rejected_ids)
  );
end;
$$;

revoke execute on function public.academy_bulk_review_child_social_settings(
  uuid, uuid[], text
) from public, anon;
grant execute on function public.academy_bulk_review_child_social_settings(
  uuid, uuid[], text
) to authenticated;

notify pgrst, 'reload schema';
