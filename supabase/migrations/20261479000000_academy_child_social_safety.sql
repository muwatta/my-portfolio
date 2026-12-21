create table if not exists public.academy_child_social_settings (
  student_id uuid primary key references auth.users(id) on delete cascade,
  age_status text not null default 'unreviewed'
    check (age_status in ('unreviewed', 'under_13', '13_or_older')),
  guardian_consent_verified_at timestamptz,
  guardian_consent_verified_by uuid references auth.users(id) on delete set null,
  direct_messages_enabled boolean not null default false,
  live_rooms_enabled boolean not null default false,
  voice_notes_enabled boolean not null default false,
  safety_reminder_acknowledged_at timestamptz,
  updated_at timestamptz not null default now(),
  check (
    age_status = 'under_13'
    or (
      guardian_consent_verified_at is null
      and guardian_consent_verified_by is null
    )
  )
);

alter table public.academy_child_social_settings enable row level security;
revoke all on public.academy_child_social_settings from anon, authenticated;

create or replace function public.academy_child_social_feature_enabled(
  target_user_id uuid,
  target_feature text
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select coalesce((
    select case
      when profile.role <> 'student' then true
      when settings.age_status = '13_or_older' then true
      when settings.age_status <> 'under_13'
        or settings.guardian_consent_verified_at is null
        or settings.safety_reminder_acknowledged_at is null
      then false
      when target_feature = 'direct_messages'
        then settings.direct_messages_enabled
      when target_feature = 'live_rooms'
        then settings.live_rooms_enabled
      when target_feature = 'voice_notes'
        then settings.live_rooms_enabled and settings.voice_notes_enabled
      else false
    end
    from public.academy_profiles profile
    left join public.academy_child_social_settings settings
      on settings.student_id = profile.id
    where profile.id = target_user_id
  ), false);
$$;

revoke execute on function public.academy_child_social_feature_enabled(uuid, text)
  from public, anon, authenticated;

create or replace function public.academy_can_use_voice_notes()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select public.academy_child_social_feature_enabled(auth.uid(), 'voice_notes');
$$;

revoke execute on function public.academy_can_use_voice_notes()
  from public, anon;
grant execute on function public.academy_can_use_voice_notes()
  to authenticated;

create or replace function public.academy_my_child_social_safety()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  profile_role public.academy_role;
  settings public.academy_child_social_settings;
  current_age_status text;
  has_guardian_consent boolean;
  reminder_required boolean;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select profile.role
    into profile_role
    from public.academy_profiles profile
   where profile.id = auth.uid();

  if profile_role is null then
    raise exception 'Academy profile not found' using errcode = '42501';
  end if;

  select child_settings.*
    into settings
    from public.academy_child_social_settings child_settings
   where child_settings.student_id = auth.uid();

  if profile_role <> 'student' then
    return jsonb_build_object(
      'age_status', 'not_applicable',
      'guardian_consent_verified', true,
      'direct_messages_enabled', true,
      'live_rooms_enabled', true,
      'voice_notes_enabled', true,
      'safety_reminder_acknowledged', true,
      'safety_reminder_required', false,
      'can_use_direct_messages', true,
      'can_use_live_rooms', true,
      'can_use_voice_notes', true
    );
  end if;

  current_age_status := coalesce(settings.age_status, 'unreviewed');
  has_guardian_consent := settings.guardian_consent_verified_at is not null;
  reminder_required :=
    current_age_status = 'under_13'
    and has_guardian_consent
    and (
      coalesce(settings.direct_messages_enabled, false)
      or coalesce(settings.live_rooms_enabled, false)
      or coalesce(settings.voice_notes_enabled, false)
    )
    and settings.safety_reminder_acknowledged_at is null;

  return jsonb_build_object(
    'age_status', current_age_status,
    'guardian_consent_verified', has_guardian_consent,
    'direct_messages_enabled', coalesce(settings.direct_messages_enabled, false),
    'live_rooms_enabled', coalesce(settings.live_rooms_enabled, false),
    'voice_notes_enabled', coalesce(settings.voice_notes_enabled, false),
    'safety_reminder_acknowledged',
      settings.safety_reminder_acknowledged_at is not null,
    'safety_reminder_required', reminder_required,
    'can_use_direct_messages',
      public.academy_child_social_feature_enabled(auth.uid(), 'direct_messages'),
    'can_use_live_rooms',
      public.academy_child_social_feature_enabled(auth.uid(), 'live_rooms'),
    'can_use_voice_notes',
      public.academy_child_social_feature_enabled(auth.uid(), 'voice_notes')
  );
end;
$$;

revoke execute on function public.academy_my_child_social_safety()
  from public, anon;
grant execute on function public.academy_my_child_social_safety()
  to authenticated;

create or replace function public.academy_get_child_social_settings(
  target_student_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  settings public.academy_child_social_settings;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not public.academy_is_admin()
     and not public.academy_school_admin_can_manage_student(target_student_id)
  then
    raise exception 'You cannot manage this student''s safety settings.'
      using errcode = '42501';
  end if;

  select child_settings.*
    into settings
    from public.academy_child_social_settings child_settings
   where child_settings.student_id = target_student_id;

  return jsonb_build_object(
    'age_status', coalesce(settings.age_status, 'unreviewed'),
    'guardian_consent_verified_at', settings.guardian_consent_verified_at,
    'guardian_consent_verified_by', settings.guardian_consent_verified_by,
    'direct_messages_enabled', coalesce(settings.direct_messages_enabled, false),
    'live_rooms_enabled', coalesce(settings.live_rooms_enabled, false),
    'voice_notes_enabled', coalesce(settings.voice_notes_enabled, false),
    'safety_reminder_acknowledged_at', settings.safety_reminder_acknowledged_at
  );
end;
$$;

revoke execute on function public.academy_get_child_social_settings(uuid)
  from public, anon;
grant execute on function public.academy_get_child_social_settings(uuid)
  to authenticated;

create or replace function public.academy_update_child_social_settings(
  target_student_id uuid,
  target_age_status text,
  guardian_consent_verified boolean,
  direct_messages_enabled boolean,
  live_rooms_enabled boolean,
  voice_notes_enabled boolean
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  student_role public.academy_role;
  previous_settings public.academy_child_social_settings;
  verified_at timestamptz;
  verified_by uuid;
  acknowledged_at timestamptz;
  next_direct_messages boolean;
  next_live_rooms boolean;
  next_voice_notes boolean;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not public.academy_is_admin()
     and not public.academy_school_admin_can_manage_student(target_student_id)
  then
    raise exception 'You cannot manage this student''s safety settings.'
      using errcode = '42501';
  end if;

  select profile.role
    into student_role
    from public.academy_profiles profile
   where profile.id = target_student_id;

  if student_role is distinct from 'student' then
    raise exception 'A student account is required.' using errcode = '22023';
  end if;
  if target_age_status is null
     or target_age_status not in ('unreviewed', 'under_13', '13_or_older')
     or guardian_consent_verified is null
     or direct_messages_enabled is null
     or live_rooms_enabled is null
     or voice_notes_enabled is null
  then
    raise exception 'Choose valid age, consent, and feature settings.'
      using errcode = '22023';
  end if;
  if target_age_status <> 'under_13' and guardian_consent_verified then
    raise exception 'Guardian consent verification applies only to under-13 accounts.'
      using errcode = '22023';
  end if;
  if target_age_status = 'under_13'
     and not guardian_consent_verified
     and (direct_messages_enabled or live_rooms_enabled or voice_notes_enabled)
  then
    raise exception 'Verify guardian consent before enabling social features.'
      using errcode = '22023';
  end if;
  if voice_notes_enabled and not live_rooms_enabled then
    raise exception 'Live rooms must be enabled before voice notes.'
      using errcode = '22023';
  end if;

  select child_settings.*
    into previous_settings
    from public.academy_child_social_settings child_settings
   where child_settings.student_id = target_student_id
   for update;

  if target_age_status = 'under_13' and guardian_consent_verified then
    verified_at := coalesce(previous_settings.guardian_consent_verified_at, now());
    verified_by := coalesce(previous_settings.guardian_consent_verified_by, auth.uid());
  else
    verified_at := null;
    verified_by := null;
  end if;

  if previous_settings.student_id is null
     or previous_settings.age_status is distinct from target_age_status
     or (previous_settings.guardian_consent_verified_at is not null)
       is distinct from (verified_at is not null)
  then
    acknowledged_at := null;
  else
    acknowledged_at := previous_settings.safety_reminder_acknowledged_at;
  end if;

  next_direct_messages :=
    target_age_status = 'under_13'
    and guardian_consent_verified
    and direct_messages_enabled;
  next_live_rooms :=
    target_age_status = 'under_13'
    and guardian_consent_verified
    and live_rooms_enabled;
  next_voice_notes :=
    target_age_status = 'under_13'
    and guardian_consent_verified
    and live_rooms_enabled
    and voice_notes_enabled;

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
    target_student_id,
    target_age_status,
    verified_at,
    verified_by,
    next_direct_messages,
    next_live_rooms,
    next_voice_notes,
    acknowledged_at,
    now()
  )
  on conflict (student_id) do update
    set age_status = excluded.age_status,
        guardian_consent_verified_at = excluded.guardian_consent_verified_at,
        guardian_consent_verified_by = excluded.guardian_consent_verified_by,
        direct_messages_enabled = excluded.direct_messages_enabled,
        live_rooms_enabled = excluded.live_rooms_enabled,
        voice_notes_enabled = excluded.voice_notes_enabled,
        safety_reminder_acknowledged_at = excluded.safety_reminder_acknowledged_at,
        updated_at = excluded.updated_at;

  return public.academy_get_child_social_settings(target_student_id);
end;
$$;

revoke execute on function public.academy_update_child_social_settings(
  uuid, text, boolean, boolean, boolean, boolean
) from public, anon;
grant execute on function public.academy_update_child_social_settings(
  uuid, text, boolean, boolean, boolean, boolean
) to authenticated;

create or replace function public.academy_acknowledge_child_social_safety()
returns timestamptz
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  acknowledged_at timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  update public.academy_child_social_settings
     set safety_reminder_acknowledged_at = now(),
         updated_at = now()
   where student_id = auth.uid()
     and age_status = 'under_13'
     and guardian_consent_verified_at is not null
     and (
       direct_messages_enabled
       or live_rooms_enabled
       or voice_notes_enabled
     )
  returning safety_reminder_acknowledged_at into acknowledged_at;

  if acknowledged_at is null then
    raise exception 'No enabled child social features require acknowledgment.'
      using errcode = '42501';
  end if;

  return acknowledged_at;
end;
$$;

revoke execute on function public.academy_acknowledge_child_social_safety()
  from public, anon;
grant execute on function public.academy_acknowledge_child_social_safety()
  to authenticated;

create or replace function public.academy_can_direct_message(
  target_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
      from public.academy_profiles sender
      join public.academy_profiles recipient
        on recipient.id = target_user_id
     where sender.id = auth.uid()
       and public.academy_child_social_feature_enabled(
         sender.id,
         'direct_messages'
       )
       and public.academy_child_social_feature_enabled(
         recipient.id,
         'direct_messages'
       )
       and (
         (
           sender.role = 'student'
           and (
             exists (
               select 1 from public.academy_admins global_admin
                where global_admin.user_id = recipient.id
             )
             or exists (
               select 1 from public.academy_school_admins school_admin
                where school_admin.user_id = recipient.id
                  and sender.school_id is not null
                  and school_admin.school_id = sender.school_id
             )
           )
         )
         or (
           recipient.role = 'student'
           and (
             exists (
               select 1 from public.academy_admins global_admin
                where global_admin.user_id = sender.id
             )
             or exists (
               select 1 from public.academy_school_admins school_admin
                where school_admin.user_id = sender.id
                  and recipient.school_id is not null
                  and school_admin.school_id = recipient.school_id
             )
           )
         )
       )
  );
$$;

revoke execute on function public.academy_can_direct_message(uuid)
  from public, anon;
grant execute on function public.academy_can_direct_message(uuid)
  to authenticated;

create or replace function public.academy_direct_message_contacts()
returns table (
  contact_id uuid,
  display_name text,
  email text,
  school_name text,
  is_superadmin boolean,
  unread_count bigint,
  last_message_at timestamptz
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  caller_role public.academy_role;
begin
  select profile.role
    into caller_role
    from public.academy_profiles profile
   where profile.id = auth.uid();

  if auth.uid() is null or caller_role is null then
    raise exception 'Authentication required';
  end if;

  if caller_role = 'student'
     and not public.academy_child_social_feature_enabled(
       auth.uid(),
       'direct_messages'
     )
  then
    return;
  end if;

  if caller_role = 'student'
     and not public.academy_is_admin()
     and not public.academy_is_school_admin()
  then
    return query
      with contacts as (
        select profile.id, profile.display_name, profile.email,
               school.name as school_name, true as is_superadmin
          from public.academy_admins global_admin
          join public.academy_profiles profile
            on profile.id = global_admin.user_id
          left join public.academy_schools school
            on school.id = profile.school_id
        union
        select profile.id, profile.display_name, profile.email,
               school.name as school_name, false as is_superadmin
          from public.academy_school_admins school_admin
          join public.academy_profiles student
            on student.id = auth.uid()
           and student.role = 'student'
           and student.school_id = school_admin.school_id
          join public.academy_profiles profile
            on profile.id = school_admin.user_id
          left join public.academy_schools school
            on school.id = school_admin.school_id
         where not exists (
           select 1 from public.academy_admins global_admin
            where global_admin.user_id = school_admin.user_id
         )
      )
      select contact.id,
             coalesce(nullif(btrim(contact.display_name), ''), contact.email, 'Academy administrator'),
             contact.email,
             contact.school_name,
             contact.is_superadmin,
             count(message.id) filter (
               where message.recipient_id = auth.uid()
                 and message.read_at is null
             )::bigint,
             max(message.created_at)
        from contacts contact
        left join public.academy_direct_messages message
          on (message.sender_id = auth.uid() and message.recipient_id = contact.id)
          or (message.recipient_id = auth.uid() and message.sender_id = contact.id)
       group by contact.id, contact.display_name, contact.email,
                contact.school_name, contact.is_superadmin
       order by contact.is_superadmin desc,
                coalesce(nullif(btrim(contact.display_name), ''), contact.email);
    return;
  end if;

  if not public.academy_is_admin() and not public.academy_is_school_admin() then
    raise exception 'Administrator access required';
  end if;

  return query
    select student.id,
           coalesce(nullif(btrim(student.display_name), ''), student.email, 'Student'),
           student.email,
           school.name,
           false,
           count(message.id) filter (
             where message.recipient_id = auth.uid()
               and message.read_at is null
           )::bigint,
           max(message.created_at)
      from public.academy_profiles student
      left join public.academy_schools school
        on school.id = student.school_id
      left join public.academy_direct_messages message
        on (message.sender_id = auth.uid() and message.recipient_id = student.id)
        or (message.recipient_id = auth.uid() and message.sender_id = student.id)
     where student.role = 'student'
       and public.academy_can_direct_message(student.id)
     group by student.id, student.display_name, student.email, school.name
     order by max(message.created_at) desc nulls last,
              coalesce(nullif(btrim(student.display_name), ''), student.email);
end;
$$;

revoke execute on function public.academy_direct_message_contacts()
  from public, anon;
grant execute on function public.academy_direct_message_contacts()
  to authenticated;

create or replace function public.academy_can_access_live_room(
  target_room_id uuid
)
returns boolean
language sql
security definer
set search_path = pg_catalog, public, auth
stable
as $$
  select
    auth.uid() is not null
    and public.academy_child_social_feature_enabled(auth.uid(), 'live_rooms')
    and (
      public.academy_is_teacher()
      or public.academy_is_admin()
      or exists (
        select 1
        from public.academy_live_rooms room
        join public.academy_schedules schedule
          on schedule.id = room.schedule_id
        join public.academy_enrollments enrollment
          on enrollment.course_id = schedule.course_id
         and enrollment.student_id = auth.uid()
         and enrollment.status = 'active'
        where room.id = target_room_id
          and room.status <> 'ended'
          and schedule.published
      )
    );
$$;

revoke execute on function public.academy_can_access_live_room(uuid)
  from public, anon;
grant execute on function public.academy_can_access_live_room(uuid)
  to authenticated;

drop policy if exists academy_live_messages_read
  on public.academy_live_messages;
create policy academy_live_messages_read
  on public.academy_live_messages
  for select to authenticated
  using (
    public.academy_can_access_live_room(room_id)
    and (
      audio_path is null
      or public.academy_can_use_voice_notes()
    )
  );

drop policy if exists academy_voice_notes_self_insert on storage.objects;
create policy academy_voice_notes_self_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'live-voice-notes'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.academy_can_use_voice_notes()
  );

drop policy if exists academy_voice_notes_self_read on storage.objects;
create policy academy_voice_notes_self_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'live-voice-notes'
    and (
      (
        (storage.foldername(name))[1] = auth.uid()::text
        and public.academy_can_use_voice_notes()
      )
      or public.academy_is_teacher()
    )
  );

create or replace function public.academy_enforce_child_voice_note_settings()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if new.audio_path is not null
     and not public.academy_child_social_feature_enabled(
       new.sender_id,
       'voice_notes'
     )
  then
    raise exception 'Voice notes are not enabled for this student account.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.academy_enforce_child_voice_note_settings()
  from public, anon, authenticated;

drop trigger if exists academy_enforce_child_voice_note_settings
  on public.academy_live_messages;
create trigger academy_enforce_child_voice_note_settings
  before insert on public.academy_live_messages
  for each row execute function public.academy_enforce_child_voice_note_settings();

drop policy if exists academy_live_room_realtime_select
  on realtime.messages;
create policy academy_live_room_realtime_select
  on realtime.messages
  for select to authenticated
  using (
    case
      when realtime.topic() ~ '^academy-room-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.academy_can_access_live_room(
        substring(realtime.topic() from 14)::uuid
      )
      else false
    end
  );

drop policy if exists academy_live_room_realtime_insert
  on realtime.messages;
create policy academy_live_room_realtime_insert
  on realtime.messages
  for insert to authenticated
  with check (
    case
      when realtime.topic() ~ '^academy-room-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.academy_can_access_live_room(
        substring(realtime.topic() from 14)::uuid
      )
      else false
    end
  );
