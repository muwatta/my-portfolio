begin;

select plan(5);

set local role authenticated;
select lives_ok(
  $$select id, lesson_id, instructions, choices from public.academy_exercises limit 1$$,
  'safe columns readable'
);
select throws_ok(
  $$select correct_answer from public.academy_exercises limit 1$$,
  '42501',
  null,
  'answer key not readable by browser'
);
select throws_ok(
  $$select explanation from public.academy_exercises limit 1$$,
  '42501',
  null,
  'explanation not readable by browser'
);
select throws_ok(
  $$select * from public.academy_exercises limit 1$$,
  '42501',
  null,
  'select star not readable by browser'
);

set local role anon;
select throws_ok(
  $$select id from public.academy_exercises limit 1$$,
  '42501',
  null,
  'anon not readable'
);

select * from finish();
rollback;
