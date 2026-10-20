-- Preserve Academy records and attribution while allowing their auth owner to
-- be removed. A restrictive creator/appointing-admin foreign key can make the
-- Auth Admin API return "Database error deleting user".

alter table public.academy_graders
  alter column appointed_by drop not null,
  drop constraint if exists academy_graders_appointed_by_fkey,
  add constraint academy_graders_appointed_by_fkey
    foreign key (appointed_by) references auth.users(id) on delete set null;

alter table public.academy_school_admins
  alter column created_by drop not null,
  drop constraint if exists academy_school_admins_created_by_fkey,
  add constraint academy_school_admins_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete set null;

alter table public.academy_exam_questions
  alter column created_by drop not null,
  drop constraint if exists academy_exam_questions_created_by_fkey,
  add constraint academy_exam_questions_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete set null;

alter table public.academy_exams
  alter column created_by drop not null,
  drop constraint if exists academy_exams_created_by_fkey,
  add constraint academy_exams_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete set null;
