create or replace function public.academy_staff_can_manage_student(
  target_student_id uuid
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  staff_school_id uuid;
  student_school_id uuid;
begin
  if target_student_id is null then
    return false;
  end if;

  if public.academy_is_admin() then
    return true;
  end if;

  if public.academy_school_admin_can_manage_student(target_student_id) then
    return true;
  end if;

  if not public.academy_is_teacher() then
    return false;
  end if;

  select school_id
    into staff_school_id
  from public.academy_profiles
  where id = auth.uid()
    and role = 'teacher';

  select school_id
    into student_school_id
  from public.academy_profiles
  where id = target_student_id
    and role = 'student';

  if not found then
    return false;
  end if;

  if staff_school_id is not null then
    return student_school_id = staff_school_id;
  end if;

  return exists (
    select 1
    from public.academy_enrollments enrollment
    join public.academy_classes class
      on class.course_id = enrollment.course_id
     and class.created_by = auth.uid()
    join public.academy_class_members member
      on member.class_id = class.id
     and member.student_id = enrollment.student_id
     and member.status = 'active'
    where enrollment.student_id = target_student_id
      and enrollment.status = 'active'
  );
end;
$$;

revoke execute on function public.academy_staff_can_manage_student(uuid)
  from public, anon, authenticated;

create or replace function public.academy_weekly_leaderboard_audit()
returns table (
  student_id uuid,
  display_name text,
  course_title text,
  points bigint,
  rank bigint,
  period_active_seconds bigint,
  active_seconds bigint,
  last_active_at timestamptz,
  period_code text,
  period_starts_at timestamptz,
  period_ends_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  active_period_id uuid;
  active_period_code text;
  active_period_starts_at timestamptz;
  active_period_ends_at timestamptz;
begin
  if not public.academy_is_teacher()
    and not public.academy_is_school_admin()
  then
    raise exception 'Staff access required.' using errcode = '42501';
  end if;

  perform public.academy_ensure_active_week_period();

  select period.id, period.period_code, period.starts_at, period.ends_at
    into active_period_id, active_period_code,
         active_period_starts_at, active_period_ends_at
  from public.academy_leaderboard_periods period
  where period.status = 'active'
  order by period.starts_at desc
  limit 1;

  if active_period_id is null then
    return;
  end if;

  return query
  with scoped_students as (
    select profile.id, profile.display_name, profile.school_id
    from public.academy_profiles profile
    where profile.role = 'student'
      and (
        public.academy_is_admin()
        or (
          public.academy_is_school_admin()
          and exists (
            select 1
            from public.academy_school_admins school_admin
            where school_admin.user_id = auth.uid()
              and school_admin.school_id = profile.school_id
          )
        )
        or (
          public.academy_is_teacher()
          and public.academy_staff_can_manage_student(profile.id)
        )
      )
  ),
  student_points as (
    select point.student_id, sum(point.points)::bigint as points
    from public.academy_leaderboard_points point
    where point.period_id = active_period_id
      and point.verification_status = 'verified'
    group by point.student_id
  ),
  student_activity as (
    select session.student_id,
           coalesce(
             sum(session.active_seconds) filter (
               where session.started_at >= active_period_starts_at
                 and session.started_at < active_period_ends_at
             ),
             0
           )::bigint as period_active_seconds,
           sum(session.active_seconds)::bigint as active_seconds,
           max(session.last_heartbeat_at) as last_active_at
    from public.academy_learning_sessions session
    group by session.student_id
  ),
  current_courses as (
    select distinct on (enrollment.student_id)
           enrollment.student_id,
           course.title
    from public.academy_enrollments enrollment
    join public.academy_courses course on course.id = enrollment.course_id
    where enrollment.status in ('active', 'completed')
    order by enrollment.student_id, enrollment.enrolled_at desc
  ),
  ranked_students as (
    select student.id,
           student.display_name,
           course.title as course_title,
           coalesce(points.points, 0)::bigint as points,
           coalesce(activity.period_active_seconds, 0)::bigint
             as period_active_seconds,
           coalesce(activity.active_seconds, 0)::bigint as active_seconds,
           activity.last_active_at,
           row_number() over (
             order by coalesce(points.points, 0) desc, student.id
           )::bigint as rank
    from scoped_students student
    left join student_points points on points.student_id = student.id
    left join student_activity activity on activity.student_id = student.id
    left join current_courses course on course.student_id = student.id
  )
  select ranked.id,
         ranked.display_name,
         ranked.course_title,
         ranked.points,
         ranked.rank,
         ranked.period_active_seconds,
         ranked.active_seconds,
         ranked.last_active_at,
         active_period_code,
         active_period_starts_at,
         active_period_ends_at
  from ranked_students ranked
  order by ranked.rank;
end;
$$;

revoke execute on function public.academy_weekly_leaderboard_audit()
  from public, anon;
grant execute on function public.academy_weekly_leaderboard_audit()
  to authenticated;

create table if not exists public.academy_course_capstones (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null unique references public.academy_courses(id) on delete cascade,
  title text not null,
  instructions text not null,
  rubric jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.academy_course_capstones (
  course_id, title, instructions, rubric
)
select course.id,
       course.title || ' final project',
       format(
         'Design and complete an original practical project that demonstrates the skills taught in %s. Explain the problem you chose, your approach, the main features or concepts you applied, how you tested or checked your work, and what you would improve next. Submit a clear project summary and, if available, a link to your source code, demonstration, or project files. Do not include private information about yourself or other students.',
         course.title
       ),
       jsonb_build_array(
         jsonb_build_object('criterion', 'Problem definition and planning', 'points', 15),
         jsonb_build_object('criterion', 'Application of course concepts', 'points', 30),
         jsonb_build_object('criterion', 'Functionality and correctness', 'points', 25),
         jsonb_build_object('criterion', 'Testing and evidence', 'points', 15),
         jsonb_build_object('criterion', 'Explanation and reflection', 'points', 15)
       )
from public.academy_courses course
where course.published
  and course.is_active
on conflict (course_id) do nothing;

create or replace function public.academy_create_course_capstone()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.published and new.is_active then
    insert into public.academy_course_capstones (
      course_id, title, instructions, rubric
    )
    values (
      new.id,
      new.title || ' final project',
      format(
        'Design and complete an original practical project that demonstrates the skills taught in %s. Explain the problem you chose, your approach, the main features or concepts you applied, how you tested or checked your work, and what you would improve next. Submit a clear project summary and, if available, a link to your source code, demonstration, or project files. Do not include private information about yourself or other students.',
        new.title
      ),
      jsonb_build_array(
        jsonb_build_object('criterion', 'Problem definition and planning', 'points', 15),
        jsonb_build_object('criterion', 'Application of course concepts', 'points', 30),
        jsonb_build_object('criterion', 'Functionality and correctness', 'points', 25),
        jsonb_build_object('criterion', 'Testing and evidence', 'points', 15),
        jsonb_build_object('criterion', 'Explanation and reflection', 'points', 15)
      )
    )
    on conflict (course_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists academy_create_course_capstone on public.academy_courses;
create trigger academy_create_course_capstone
  after insert or update of published, is_active, title
  on public.academy_courses
  for each row execute function public.academy_create_course_capstone();
revoke execute on function public.academy_create_course_capstone()
  from public, anon, authenticated;

create table if not exists public.academy_course_capstone_submissions (
  id uuid primary key default gen_random_uuid(),
  capstone_id uuid not null references public.academy_course_capstones(id) on delete cascade,
  course_id uuid not null references public.academy_courses(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  project_title text not null check (char_length(project_title) between 4 and 120),
  project_summary text not null check (char_length(project_summary) between 50 and 10000),
  artifact_url text,
  status text not null default 'submitted'
    check (status in ('submitted', 'graded')),
  score numeric(5, 2) check (score is null or score between 0 and 100),
  feedback text,
  submitted_at timestamptz not null default now(),
  graded_at timestamptz,
  graded_by uuid references auth.users(id) on delete set null,
  unique (capstone_id, student_id)
);

create index if not exists academy_course_capstone_submissions_queue_idx
  on public.academy_course_capstone_submissions (status, submitted_at desc);

alter table public.academy_course_capstones enable row level security;
alter table public.academy_course_capstone_submissions enable row level security;
revoke all on public.academy_course_capstones,
  public.academy_course_capstone_submissions from anon, authenticated;

create table if not exists public.academy_certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_number text not null unique,
  capstone_submission_id uuid not null unique
    references public.academy_course_capstone_submissions(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.academy_courses(id) on delete cascade,
  score numeric(5, 2) not null check (score between 70 and 100),
  issued_at timestamptz not null default now()
);

create index if not exists academy_certificates_student_issued_idx
  on public.academy_certificates (student_id, issued_at desc);

alter table public.academy_certificates enable row level security;
revoke all on public.academy_certificates from anon, authenticated;

create or replace function public.academy_course_capstone_state(
  p_course_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  total_lessons integer;
  completed_lessons integer;
  is_unlocked boolean;
  capstone_row public.academy_course_capstones;
  submission_row public.academy_course_capstone_submissions;
  certificate_row public.academy_certificates;
begin
  if current_user_id is null then
    raise exception 'Sign in to view your course project.' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.academy_enrollments enrollment
    where enrollment.student_id = current_user_id
      and enrollment.course_id = p_course_id
      and enrollment.status in ('active', 'completed')
  ) then
    raise exception 'You must be enrolled in this course.' using errcode = '42501';
  end if;

  select count(*)::integer
    into total_lessons
  from public.academy_lessons lesson
  join public.academy_weeks week on week.id = lesson.week_id
  where week.course_id = p_course_id
    and week.published
    and lesson.published
    and lesson.status = 'published'
    and (lesson.release_at is null or lesson.release_at <= now());

  select count(*)::integer
    into completed_lessons
  from public.academy_lesson_progress progress
  join public.academy_lessons lesson on lesson.id = progress.lesson_id
  join public.academy_weeks week on week.id = lesson.week_id
  where progress.student_id = current_user_id
    and progress.completed_at is not null
    and week.course_id = p_course_id
    and week.published
    and lesson.published
    and lesson.status = 'published'
    and (lesson.release_at is null or lesson.release_at <= now());

  is_unlocked := total_lessons > 0 and completed_lessons = total_lessons;

  select * into capstone_row
  from public.academy_course_capstones
  where course_id = p_course_id;

  select * into submission_row
  from public.academy_course_capstone_submissions
  where course_id = p_course_id
    and student_id = current_user_id;

  select * into certificate_row
  from public.academy_certificates
  where course_id = p_course_id
    and student_id = current_user_id;

  return jsonb_build_object(
    'unlocked', is_unlocked,
    'completed_lessons', completed_lessons,
    'total_lessons', total_lessons,
    'capstone', case when capstone_row.id is null then null else jsonb_build_object(
      'id', capstone_row.id,
      'course_id', capstone_row.course_id,
      'title', capstone_row.title,
      'instructions', capstone_row.instructions,
      'rubric', capstone_row.rubric
    ) end,
    'submission', case when submission_row.id is null then null else jsonb_build_object(
      'id', submission_row.id,
      'project_title', submission_row.project_title,
      'project_summary', submission_row.project_summary,
      'artifact_url', submission_row.artifact_url,
      'status', submission_row.status,
      'score', submission_row.score,
      'feedback', submission_row.feedback,
      'submitted_at', submission_row.submitted_at,
      'graded_at', submission_row.graded_at
    ) end,
    'certificate', case when certificate_row.id is null then null else jsonb_build_object(
      'id', certificate_row.id,
      'certificate_number', certificate_row.certificate_number,
      'score', certificate_row.score,
      'issued_at', certificate_row.issued_at
    ) end
  );
end;
$$;

create or replace function public.academy_submit_course_capstone(
  p_course_id uuid,
  p_project_title text,
  p_project_summary text,
  p_artifact_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_student_id uuid := auth.uid();
  course_capstone public.academy_course_capstones;
  unlocked_state jsonb;
  submission_id uuid;
begin
  if current_student_id is null then
    raise exception 'Sign in to submit your project.' using errcode = '42501';
  end if;

  if char_length(btrim(coalesce(p_project_title, ''))) not between 4 and 120
    or char_length(btrim(coalesce(p_project_summary, ''))) not between 50 and 10000
  then
    raise exception 'Add a project title and a summary between 50 and 10,000 characters.'
      using errcode = '22023';
  end if;

  if nullif(btrim(coalesce(p_artifact_url, '')), '') is not null
    and btrim(p_artifact_url) !~* '^https?://'
  then
    raise exception 'Project links must begin with http:// or https://.'
      using errcode = '22023';
  end if;

  unlocked_state := public.academy_course_capstone_state(p_course_id);
  if not coalesce((unlocked_state ->> 'unlocked')::boolean, false) then
    raise exception 'Complete all published course lessons before submitting the final project.'
      using errcode = '42501';
  end if;

  select * into course_capstone
  from public.academy_course_capstones
  where course_id = p_course_id;

  if course_capstone.id is null then
    raise exception 'A final project is not configured for this course.';
  end if;

  if exists (
    select 1 from public.academy_certificates
    where course_id = p_course_id and student_id = current_student_id
  ) then
    raise exception 'Your certificate has already been issued for this course.';
  end if;

  insert into public.academy_course_capstone_submissions (
    capstone_id, course_id, student_id, project_title, project_summary,
    artifact_url, status, score, feedback, submitted_at, graded_at, graded_by
  )
  values (
    course_capstone.id, p_course_id, current_student_id, btrim(p_project_title),
    btrim(p_project_summary), nullif(btrim(coalesce(p_artifact_url, '')), ''),
    'submitted', null, null, now(), null, null
  )
  on conflict (capstone_id, student_id) do update
    set project_title = excluded.project_title,
        project_summary = excluded.project_summary,
        artifact_url = excluded.artifact_url,
        status = 'submitted',
        score = null,
        feedback = null,
        submitted_at = now(),
        graded_at = null,
        graded_by = null
  returning id into submission_id;

  return submission_id;
end;
$$;

create or replace function public.academy_course_capstone_review_queue()
returns table (
  submission_id uuid,
  student_id uuid,
  student_name text,
  course_id uuid,
  course_title text,
  project_title text,
  project_summary text,
  artifact_url text,
  project_instructions text,
  rubric jsonb,
  status text,
  score numeric,
  feedback text,
  submitted_at timestamptz,
  graded_at timestamptz,
  certificate_number text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.academy_can_grade() then
    raise exception 'Grader access required.' using errcode = '42501';
  end if;

  return query
  select submission.id,
         submission.student_id,
         profile.display_name,
         submission.course_id,
         course.title,
         submission.project_title,
         submission.project_summary,
         submission.artifact_url,
         capstone.instructions,
         capstone.rubric,
         submission.status,
         submission.score,
         submission.feedback,
         submission.submitted_at,
         submission.graded_at,
         certificate.certificate_number
  from public.academy_course_capstone_submissions submission
  join public.academy_profiles profile on profile.id = submission.student_id
  join public.academy_courses course on course.id = submission.course_id
  join public.academy_course_capstones capstone on capstone.id = submission.capstone_id
  left join public.academy_certificates certificate
    on certificate.capstone_submission_id = submission.id
  order by (submission.status = 'submitted') desc, submission.submitted_at desc;
end;
$$;

create or replace function public.academy_grade_course_capstone(
  p_submission_id uuid,
  p_score numeric,
  p_feedback text
)
returns public.academy_course_capstone_submissions
language plpgsql
security definer
set search_path = public
as $$
declare
  submission_row public.academy_course_capstone_submissions;
begin
  if not public.academy_can_grade() then
    raise exception 'Only an appointed grader can grade final projects.'
      using errcode = '42501';
  end if;

  if p_score is null or p_score < 0 or p_score > 100 then
    raise exception 'The project score must be between 0 and 100.'
      using errcode = '22023';
  end if;

  select * into submission_row
  from public.academy_course_capstone_submissions
  where id = p_submission_id
  for update;

  if submission_row.id is null then
    raise exception 'Final project submission not found.';
  end if;

  if exists (
    select 1 from public.academy_certificates certificate
    where certificate.capstone_submission_id = submission_row.id
  ) then
    raise exception 'A certificate has already been issued for this project.'
      using errcode = '42501';
  end if;

  update public.academy_course_capstone_submissions
  set status = 'graded',
      score = p_score,
      feedback = nullif(btrim(coalesce(p_feedback, '')), ''),
      graded_at = now(),
      graded_by = auth.uid()
  where id = p_submission_id
  returning * into submission_row;

  if p_score >= 70 then
    insert into public.academy_certificates (
      certificate_number, capstone_submission_id, student_id, course_id, score
    )
    values (
      format(
        'ATE-%s-%s',
        to_char(now(), 'YYYY'),
        upper(replace(gen_random_uuid()::text, '-', ''))
      ),
      submission_row.id,
      submission_row.student_id,
      submission_row.course_id,
      p_score
    )
    on conflict (capstone_submission_id) do nothing;
  end if;

  return submission_row;
end;
$$;

create or replace function public.academy_my_certificates()
returns table (
  id uuid,
  certificate_number text,
  student_name text,
  course_title text,
  score numeric,
  issued_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select certificate.id,
         certificate.certificate_number,
         profile.display_name,
         course.title,
         certificate.score,
         certificate.issued_at
  from public.academy_certificates certificate
  join public.academy_profiles profile on profile.id = certificate.student_id
  join public.academy_courses course on course.id = certificate.course_id
  where certificate.student_id = auth.uid()
  order by certificate.issued_at desc;
$$;

revoke execute on function public.academy_course_capstone_state(uuid)
  from public, anon;
revoke execute on function public.academy_submit_course_capstone(uuid, text, text, text)
  from public, anon;
revoke execute on function public.academy_course_capstone_review_queue()
  from public, anon;
revoke execute on function public.academy_grade_course_capstone(uuid, numeric, text)
  from public, anon;
revoke execute on function public.academy_my_certificates()
  from public, anon;
grant execute on function public.academy_course_capstone_state(uuid)
  to authenticated;
grant execute on function public.academy_submit_course_capstone(uuid, text, text, text)
  to authenticated;
grant execute on function public.academy_course_capstone_review_queue()
  to authenticated;
grant execute on function public.academy_grade_course_capstone(uuid, numeric, text)
  to authenticated;
grant execute on function public.academy_my_certificates()
  to authenticated;

notify pgrst, 'reload schema';
