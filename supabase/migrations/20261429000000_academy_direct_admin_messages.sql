-- Direct student-to-administrator messaging. Authorization is enforced in
-- Postgres so a modified client cannot contact another school's staff.

alter table public.academy_notifications
  add column if not exists related_user_id uuid
    references auth.users(id) on delete set null;

alter table public.academy_notifications
  drop constraint if exists academy_notifications_type_check;

alter table public.academy_notifications
  add constraint academy_notifications_type_check
  check (
    type in (
      'lesson',
      'assignment',
      'feedback',
      'badge',
      'live_class',
      'announcement',
      'password_policy_update',
      'registration',
      'message'
    )
  );

create table if not exists public.academy_direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (
    length(btrim(body)) between 1 and 2000
  ),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint academy_direct_messages_distinct_participants
    check (sender_id <> recipient_id)
);

create index if not exists academy_direct_messages_sender_created_idx
  on public.academy_direct_messages (sender_id, created_at desc);
create index if not exists academy_direct_messages_recipient_created_idx
  on public.academy_direct_messages (recipient_id, created_at desc);

alter table public.academy_direct_messages enable row level security;
revoke all on public.academy_direct_messages from anon, authenticated;
grant select, insert on public.academy_direct_messages to authenticated;
grant update (read_at) on public.academy_direct_messages to authenticated;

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
       and (
         (
           sender.role = 'student'
           and (
             exists (
               select 1
                 from public.academy_admins global_admin
                where global_admin.user_id = recipient.id
             )
             or exists (
               select 1
                 from public.academy_school_admins school_admin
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
               select 1
                 from public.academy_admins global_admin
                where global_admin.user_id = sender.id
             )
             or exists (
               select 1
                 from public.academy_school_admins school_admin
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

drop policy if exists academy_direct_messages_participant_read
  on public.academy_direct_messages;
create policy academy_direct_messages_participant_read
  on public.academy_direct_messages
  for select to authenticated
  using (
    (sender_id = auth.uid()
      and public.academy_can_direct_message(recipient_id))
    or (recipient_id = auth.uid()
      and public.academy_can_direct_message(sender_id))
  );

drop policy if exists academy_direct_messages_authorized_send
  on public.academy_direct_messages;
create policy academy_direct_messages_authorized_send
  on public.academy_direct_messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.academy_can_direct_message(recipient_id)
  );

drop policy if exists academy_direct_messages_recipient_read
  on public.academy_direct_messages;
create policy academy_direct_messages_recipient_read
  on public.academy_direct_messages
  for update to authenticated
  using (
    recipient_id = auth.uid()
    and public.academy_can_direct_message(sender_id)
  )
  with check (
    recipient_id = auth.uid()
    and public.academy_can_direct_message(sender_id)
  );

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
         where exists (
           select 1 from public.academy_profiles student
            where student.id = auth.uid() and student.role = 'student'
         )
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
      from public.academy_direct_messages message
      join public.academy_profiles student
        on student.id = case
          when message.sender_id = auth.uid() then message.recipient_id
          else message.sender_id
        end
       and student.role = 'student'
      left join public.academy_schools school
        on school.id = student.school_id
     where (message.sender_id = auth.uid() or message.recipient_id = auth.uid())
       and public.academy_can_direct_message(student.id)
     group by student.id, student.display_name, student.email, school.name
     order by max(message.created_at) desc;
end;
$$;

revoke execute on function public.academy_direct_message_contacts()
  from public, anon;
grant execute on function public.academy_direct_message_contacts()
  to authenticated;

create or replace function public.academy_notify_direct_message()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  sender_name text;
begin
  select coalesce(nullif(btrim(profile.display_name), ''), profile.email, 'An Academy member')
    into sender_name
    from public.academy_profiles profile
   where profile.id = new.sender_id;

  insert into public.academy_notifications (
    user_id, type, title, message, related_user_id
  )
  values (
    new.recipient_id,
    'message',
    'New direct message',
    format('%s sent you a message.', sender_name),
    new.sender_id
  );

  return new;
end;
$$;

revoke execute on function public.academy_notify_direct_message()
  from public, anon, authenticated;

drop trigger if exists academy_notify_direct_message
  on public.academy_direct_messages;
create trigger academy_notify_direct_message
  after insert on public.academy_direct_messages
  for each row execute function public.academy_notify_direct_message();

do $$
begin
  alter publication supabase_realtime
    add table public.academy_direct_messages;
exception when duplicate_object then
  null;
end;
$$;

do $$
begin
  alter publication supabase_realtime
    add table public.academy_class_members;
exception when duplicate_object then
  null;
end;
$$;

notify pgrst, 'reload schema';
