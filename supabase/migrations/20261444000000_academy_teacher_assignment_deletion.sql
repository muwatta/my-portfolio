-- Preserve school assignments while allowing the administrator who created
-- them to be removed.

alter table public.academy_teacher_schools
  alter column assigned_by drop not null,
  drop constraint if exists academy_teacher_schools_assigned_by_fkey,
  add constraint academy_teacher_schools_assigned_by_fkey
    foreign key (assigned_by) references auth.users(id) on delete set null;
