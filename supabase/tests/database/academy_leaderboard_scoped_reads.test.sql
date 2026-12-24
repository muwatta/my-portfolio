begin;

select plan(15);

alter table public.academy_profiles disable trigger academy_validate_student_school;

insert into public.academy_schools (id, name, code, state)
values
  ('20000000-0000-4000-8000-000000000001', 'School A Fixture', 'LB-A', 'Fixture State'),
  ('20000000-0000-4000-8000-000000000002', 'School B Fixture', 'LB-B', 'Fixture State'),
  ('20000000-0000-4000-8000-000000000003', 'School C Fixture', 'LB-C', 'Fixture State')
on conflict (id) do update set name = excluded.name;

insert into public.academy_regions (id, name, code)
values
  ('30000000-0000-4000-8000-000000000001', 'Region One Fixture', 'LB-R1'),
  ('30000000-0000-4000-8000-000000000002', 'Region Two Fixture', 'LB-R2')
on conflict (id) do update set name = excluded.name;

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
values
  ('45501f33-911d-495b-a994-ba654683e521', 'leaderboard-admin.fixture@example.test', '{"academy_account_type":"staff"}'::jsonb, '{}'::jsonb),
  ('10000000-0000-4000-8000-000000000001', 'leaderboard-a.fixture@example.test', '{}'::jsonb, '{"school_code":"LB-A","display_name":"Alice Alpha"}'::jsonb),
  ('10000000-0000-4000-8000-000000000002', 'leaderboard-b.fixture@example.test', '{}'::jsonb, '{"school_code":"LB-B","display_name":"Bob Beta"}'::jsonb),
  ('10000000-0000-4000-8000-000000000003', 'leaderboard-c.fixture@example.test', '{}'::jsonb, '{"school_code":"LB-C","display_name":"Carol Gamma"}'::jsonb),
  ('10000000-0000-4000-8000-000000000004', 'leaderboard-none.fixture@example.test', '{}'::jsonb, '{"school_code":"LB-A","display_name":"No School Student"}'::jsonb)
on conflict (id) do update set
  email = excluded.email,
  raw_app_meta_data = excluded.raw_app_meta_data,
  raw_user_meta_data = excluded.raw_user_meta_data;

insert into public.academy_admins (user_id)
values ('45501f33-911d-495b-a994-ba654683e521')
on conflict (user_id) do nothing;

create or replace function public.academy_primary_admin_id()
returns uuid
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select '45501f33-911d-495b-a994-ba654683e521'::uuid;
$$;

insert into public.academy_profiles (
  id, display_name, role, school_id
)
select id,
       case id::text
         when '10000000-0000-4000-8000-000000000001' then 'Alice Alpha'
         when '10000000-0000-4000-8000-000000000002' then 'Bob Beta'
         when '10000000-0000-4000-8000-000000000003' then 'Carol Gamma'
         else 'Fixture Name'
       end,
       'student',
       null
from auth.users
where id in (
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000004'
)
on conflict (id) do update set
  display_name = excluded.display_name,
  role = excluded.role;

insert into public.academy_schools (id, name, code, state)
values
  ('20000000-0000-4000-8000-000000000001', 'School A Fixture', 'LB-A', 'Fixture State'),
  ('20000000-0000-4000-8000-000000000002', 'School B Fixture', 'LB-B', 'Fixture State'),
  ('20000000-0000-4000-8000-000000000003', 'School C Fixture', 'LB-C', 'Fixture State')
on conflict (id) do update set name = excluded.name;

insert into public.academy_regions (id, name, code)
values
  ('30000000-0000-4000-8000-000000000001', 'Region One Fixture', 'LB-R1'),
  ('30000000-0000-4000-8000-000000000002', 'Region Two Fixture', 'LB-R2')
on conflict (id) do update set name = excluded.name;

update public.academy_schools
set region_id = '30000000-0000-4000-8000-000000000001'
where id in (
  '20000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000002'
);
update public.academy_schools
set region_id = '30000000-0000-4000-8000-000000000002'
where id = '20000000-0000-4000-8000-000000000003';

update public.academy_profiles
set school_id = '20000000-0000-4000-8000-000000000001'
where id = '10000000-0000-4000-8000-000000000001';
update public.academy_profiles
set school_id = '20000000-0000-4000-8000-000000000002'
where id = '10000000-0000-4000-8000-000000000002';
update public.academy_profiles
set school_id = '20000000-0000-4000-8000-000000000003'
where id = '10000000-0000-4000-8000-000000000003';
update public.academy_profiles
set school_id = null
where id = '10000000-0000-4000-8000-000000000004';

alter table public.academy_profiles enable trigger academy_validate_student_school;

insert into public.academy_leaderboard_periods (id, period_code, starts_at, ends_at)
values (
  '40000000-0000-4000-8000-000000000001',
  'LB-FIXTURE-WEEK',
  now() - interval '1 day',
  now() + interval '6 days'
)
on conflict (period_code) do update set status = 'active';
update public.academy_leaderboard_periods
set status = 'active'
where id = '40000000-0000-4000-8000-000000000001';

insert into public.academy_leaderboard_points (
  student_id, period_id, source_type, points, verification_status
)
values
  ('10000000-0000-4000-8000-000000000001',
   '40000000-0000-4000-8000-000000000001', 'lesson', 30, 'verified'),
  ('10000000-0000-4000-8000-000000000002',
   '40000000-0000-4000-8000-000000000001', 'lesson', 20, 'verified'),
  ('10000000-0000-4000-8000-000000000003',
   '40000000-0000-4000-8000-000000000001', 'lesson', 10, 'verified')
on conflict do nothing;

select set_config('request.jwt.claim.sub',
  '10000000-0000-4000-8000-000000000001', true);
set local role authenticated;

select is(
  (select count(*) from public.get_leaderboard(null, 'weekly', 100, null)
   where student_id = '10000000-0000-4000-8000-000000000002'),
  0::bigint,
  'a school-mode student cannot read another school'
);

select throws_ok(
  $$select * from public.academy_leaderboard_standings$$,
  '42501',
  null,
  'standings table is not readable by authenticated students'
);

select set_config('request.jwt.claim.sub',
  '45501f33-911d-495b-a994-ba654683e521', true);
select is(public.is_superadmin(), true, 'fixture user resolves as superadmin');
select lives_ok(
  $$select public.set_leaderboard_mode(
    'platform', null, 'region'
  )$$,
  'superadmin can set platform region mode'
);

select set_config('request.jwt.claim.sub',
  '10000000-0000-4000-8000-000000000001', true);
select is(
  (select count(*) from public.get_leaderboard(null, 'weekly', 100, null)
   where student_id = '10000000-0000-4000-8000-000000000002'),
  1::bigint,
  'region mode sees a student in another school within the same region'
);
select is(
  (select count(*) from public.get_leaderboard(null, 'weekly', 100, null)
   where student_id = '10000000-0000-4000-8000-000000000003'),
  0::bigint,
  'region mode excludes a student in another region'
);

select set_config('request.jwt.claim.sub',
  '45501f33-911d-495b-a994-ba654683e521', true);
select lives_ok(
  $$select public.set_leaderboard_mode(
    'platform', null, 'global'
  )$$,
  'superadmin can set platform global mode'
);

select set_config('request.jwt.claim.sub',
  '10000000-0000-4000-8000-000000000001', true);
select is(
  (select count(*) from public.get_leaderboard(null, 'weekly', 100, null)
   where student_id = '10000000-0000-4000-8000-000000000003'),
  1::bigint,
  'global mode returns everyone'
);

select set_config('request.jwt.claim.sub',
  '45501f33-911d-495b-a994-ba654683e521', true);
select lives_ok(
  $$select public.set_leaderboard_mode(
    'school',
    '20000000-0000-4000-8000-000000000001',
    'school'
  )$$,
  'superadmin can set a per-school override'
);

select set_config('request.jwt.claim.sub',
  '10000000-0000-4000-8000-000000000001', true);
select is(
  (select count(*) from public.get_leaderboard(null, 'weekly', 100, null)
   where student_id = '10000000-0000-4000-8000-000000000003'),
  0::bigint,
  'a school override beats the global platform default'
);

select set_config('request.jwt.claim.sub',
  '10000000-0000-4000-8000-000000000002', true);
select throws_ok(
  $$select public.set_leaderboard_mode(
    'platform', null, 'global'
  )$$,
  '42501',
  null,
  'a non-superadmin cannot change leaderboard mode'
);

select set_config('request.jwt.claim.sub',
  '10000000-0000-4000-8000-000000000004', true);
select is(
  (select count(*) from public.get_leaderboard(null, 'weekly', 100, null)
   where student_id <> '10000000-0000-4000-8000-000000000004'),
  0::bigint,
  'a no-school student cannot see any global rows'
);

select set_config('request.jwt.claim.sub',
  '45501f33-911d-495b-a994-ba654683e521', true);
select lives_ok(
  $$select public.set_leaderboard_mode(
    'platform', null, 'school'
  )$$,
  'audited platform mode change executes'
);
select ok(
  jsonb_array_length(
    public.get_leaderboard_admin_settings() -> 'audit'
  ) > 0,
  'every settings change has an audit row'
);

select is(
  (select count(*) from public.academy_weekly_leaderboard(null)
   where student_id = '10000000-0000-4000-8000-000000000003'),
  0::bigint,
  'the old weekly RPC compatibility wrapper remains scoped'
);

select * from finish();
rollback;
