create sequence if not exists public.academy_staff_number_seq;

create table if not exists public.academy_staff_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  staff_number text not null unique,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint academy_staff_accounts_number_format_ck
    check (staff_number ~ '^ATE-S-[0-9]{6}$')
);

alter table public.academy_staff_accounts enable row level security;
drop policy if exists academy_staff_accounts_read on public.academy_staff_accounts;
create policy academy_staff_accounts_read
  on public.academy_staff_accounts for select to authenticated
  using (public.academy_is_admin() or user_id = auth.uid());
revoke all on public.academy_staff_accounts from anon;
revoke insert, update, delete on public.academy_staff_accounts from authenticated;
grant select on public.academy_staff_accounts to authenticated;
grant select, insert, update, delete on public.academy_staff_accounts to service_role;
grant usage, select on sequence public.academy_staff_number_seq to service_role;

create or replace function public.academy_next_staff_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  next_number bigint;
begin
  next_number := nextval('public.academy_staff_number_seq');
  if next_number > 999999 then
    raise exception 'Academy staff IDs are exhausted.';
  end if;
  return 'ATE-S-' || lpad(next_number::text, 6, '0');
end;
$$;

revoke all on function public.academy_next_staff_number() from public, anon, authenticated;
grant execute on function public.academy_next_staff_number() to service_role;

create or replace function public.academy_registration_claim_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  selected_school public.academy_schools%rowtype;
  profile_row public.academy_profiles%rowtype;
  code_row public.academy_registration_codes%rowtype;
  target_year integer;
  next_serial integer;
begin
  if new.raw_app_meta_data ->> 'academy_account_type' = 'staff' then
    insert into public.academy_profiles (id, display_name, role, email)
    values (
      new.id,
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
        split_part(new.email, '@', 1)
      ),
      'teacher',
      null
    )
    on conflict (id) do update set
      display_name = excluded.display_name,
      role = 'teacher',
      email = null,
      updated_at = now();
    return new;
  end if;

  if tg_op = 'INSERT' then
    select * into selected_school
    from public.academy_schools
    where code = nullif(new.raw_user_meta_data ->> 'school_code', '')
      and is_active;

    if not found then
      raise exception 'Select a school from the available Academy school list.';
    end if;

    insert into public.academy_profiles (
      id, display_name, role, school_id, state, city, email
    ) values (
      new.id,
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
        split_part(new.email, '@', 1)
      ),
      'student',
      selected_school.id,
      selected_school.state,
      selected_school.city,
      lower(new.email)
    );
  elsif old.email_confirmed_at is not null or new.email_confirmed_at is null then
    return new;
  end if;

  if new.email_confirmed_at is null then
    return new;
  end if;

  select * into profile_row
  from public.academy_profiles
  where id = new.id
  for update;

  if not found then
    raise exception 'The student profile could not be found for email confirmation.';
  end if;

  target_year := extract(year from new.email_confirmed_at)::integer;

  if profile_row.registration_code_id is not null then
    select * into code_row
    from public.academy_registration_codes
    where id = profile_row.registration_code_id
    for update;

    if not found or code_row.claimed_by <> new.id then
      raise exception 'The student registration number could not be verified.';
    end if;

    if code_row.status = 'provisional' then
      update public.academy_registration_codes
      set status = 'claimed',
          accepted_at = coalesce(accepted_at, new.email_confirmed_at),
          updated_at = now()
      where id = code_row.id
      returning * into code_row;

      insert into public.academy_registration_audit (
        actor_id, student_id, registration_code_id, registration_number, action, metadata
      ) values (
        new.id, new.id, code_row.id, code_row.registration_number, 'confirmed',
        jsonb_build_object('source', 'email_confirmation')
      );
    end if;

    return new;
  end if;

  select * into code_row
  from public.academy_registration_codes
  where claimed_by = new.id
  for update;

  if found then
    if code_row.status = 'provisional' then
      update public.academy_registration_codes
      set status = 'claimed',
          accepted_at = coalesce(accepted_at, new.email_confirmed_at),
          updated_at = now()
      where id = code_row.id
      returning * into code_row;

      insert into public.academy_registration_audit (
        actor_id, student_id, registration_code_id, registration_number, action, metadata
      ) values (
        new.id, new.id, code_row.id, code_row.registration_number, 'confirmed',
        jsonb_build_object('source', 'email_confirmation')
      );
    end if;

    perform set_config('academy.registration_change', '1', true);
    update public.academy_profiles
    set registration_code_id = code_row.id, updated_at = now()
    where id = new.id;
    perform set_config('academy.registration_change', '0', true);

    return new;
  end if;

  next_serial := public.academy_next_registration_serial(target_year);
  insert into public.academy_registration_codes (
    registration_year, serial_number, status, claimed_by, claimed_at, accepted_at, updated_at
  ) values (
    target_year, next_serial, 'claimed', new.id, new.email_confirmed_at,
    new.email_confirmed_at, now()
  )
  returning * into code_row;

  perform set_config('academy.registration_change', '1', true);
  update public.academy_profiles
  set registration_code_id = code_row.id, updated_at = now()
  where id = new.id;
  perform set_config('academy.registration_change', '0', true);

  insert into public.academy_registration_audit (
    actor_id, student_id, registration_code_id, registration_number, action, metadata
  ) values (
    new.id, new.id, code_row.id, code_row.registration_number, 'assigned',
    jsonb_build_object('source', 'email_confirmation', 'status', 'claimed')
  );

  return new;
end;
$$;

create or replace function public.academy_notify_admin_of_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  student_name text;
begin
  if new.raw_app_meta_data ->> 'academy_account_type' = 'staff' then
    return new;
  end if;

  student_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'New student'
  );

  insert into public.academy_notifications (user_id, type, title, message)
  select admin.user_id,
         'registration',
         'New student signup',
         format(
           '%s (%s) just signed up. Review registrations to place them in a course.',
           student_name,
           coalesce(new.email, 'email unavailable')
         )
    from public.academy_admins admin;

  return new;
end;
$$;

alter table public.academy_profiles
  add column if not exists possible_duplicate_of uuid
    references public.academy_profiles(id) on delete set null;

create index if not exists academy_profiles_possible_duplicate_idx
  on public.academy_profiles (possible_duplicate_of)
  where possible_duplicate_of is not null;

update public.academy_profiles student
set possible_duplicate_of = (
  select matching.id
  from public.academy_profiles matching
  where matching.id <> student.id
    and matching.role = 'student'
    and matching.school_id = student.school_id
    and lower(regexp_replace(btrim(matching.display_name), '\s+', ' ', 'g')) =
        lower(regexp_replace(btrim(student.display_name), '\s+', ' ', 'g'))
  order by matching.created_at, matching.id
  limit 1
)
where student.role = 'student'
  and student.school_id is not null
  and nullif(btrim(student.display_name), '') is not null
  and exists (
    select 1
    from public.academy_profiles matching
    where matching.id <> student.id
      and matching.role = 'student'
      and matching.school_id = student.school_id
      and lower(regexp_replace(btrim(matching.display_name), '\s+', ' ', 'g')) =
          lower(regexp_replace(btrim(student.display_name), '\s+', ' ', 'g'))
  );

create or replace function public.academy_flag_possible_duplicate_student()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  matching_student uuid;
begin
  if new.role <> 'student'
    or new.school_id is null
    or nullif(btrim(new.display_name), '') is null then
    new.possible_duplicate_of := null;
    return new;
  end if;

  select profile.id into matching_student
  from public.academy_profiles profile
  where profile.id <> new.id
    and profile.role = 'student'
    and profile.school_id = new.school_id
    and lower(regexp_replace(btrim(profile.display_name), '\s+', ' ', 'g')) =
        lower(regexp_replace(btrim(new.display_name), '\s+', ' ', 'g'))
  order by profile.created_at, profile.id
  limit 1;

  new.possible_duplicate_of := matching_student;
  return new;
end;
$$;

drop trigger if exists academy_flag_possible_duplicate_student on public.academy_profiles;
create trigger academy_flag_possible_duplicate_student
  before insert or update of display_name, school_id, role
  on public.academy_profiles
  for each row execute function public.academy_flag_possible_duplicate_student();

-- Auth deletion must not be blocked by historical attribution foreign keys.
-- Student-owned records still cascade; attribution-only references are nulled.
do $$
declare
  foreign_key record;
  key_column text;
  delete_action text;
  definition text;
begin
  for foreign_key in
    select constraint_row.oid,
           constraint_row.conname,
           constraint_row.conrelid::regclass as table_name,
           array(
             select attribute_row.attname
             from unnest(constraint_row.conkey) with ordinality fk_column(attnum, ordinal)
             join pg_attribute attribute_row
               on attribute_row.attrelid = constraint_row.conrelid
              and attribute_row.attnum = fk_column.attnum
             order by fk_column.ordinal
           ) as key_columns
    from pg_constraint constraint_row
    where constraint_row.contype = 'f'
      and constraint_row.confrelid = 'auth.users'::regclass
      and constraint_row.connamespace = 'public'::regnamespace
      and constraint_row.confdeltype in ('a', 'r')
  loop
    if cardinality(foreign_key.key_columns) <> 1 then
      raise warning 'Skipping composite auth.users foreign key: %.%', foreign_key.table_name, foreign_key.conname;
      continue;
    end if;

    key_column := foreign_key.key_columns[1];
    if key_column in (
      'student_id',
      'user_id',
      'sender_id',
      'recipient_id',
      'owner_id'
    ) then
      delete_action := 'CASCADE';
    else
      execute format(
        'alter table %s alter column %I drop not null',
        foreign_key.table_name,
        key_column
      );
      delete_action := 'SET NULL';
    end if;

    select pg_get_constraintdef(foreign_key.oid) into definition;
    definition := regexp_replace(
      definition,
      '\s+ON DELETE (NO ACTION|RESTRICT|CASCADE|SET NULL|SET DEFAULT)',
      '',
      'i'
    );

    execute format(
      'alter table %s drop constraint %I',
      foreign_key.table_name,
      foreign_key.conname
    );
    execute format(
      'alter table %s add constraint %I %s ON DELETE %s',
      foreign_key.table_name,
      foreign_key.conname,
      definition,
      delete_action
    );
  end loop;
end;
$$;
