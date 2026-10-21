alter table public.academy_leaderboard_points enable row level security;

drop policy if exists academy_leaderboard_points_read
  on public.academy_leaderboard_points;
create policy academy_leaderboard_points_read
on public.academy_leaderboard_points
for select to authenticated
using (
  student_id = auth.uid()
  or public.academy_is_teacher()
  or public.academy_is_admin()
);

drop policy if exists academy_leaderboard_points_manage
  on public.academy_leaderboard_points;
create policy academy_leaderboard_points_manage
on public.academy_leaderboard_points
for all to authenticated
using (public.academy_is_teacher() or public.academy_is_admin())
with check (public.academy_is_teacher() or public.academy_is_admin());

revoke insert, update, delete
on public.academy_leaderboard_points from authenticated;
grant select
on public.academy_leaderboard_points to authenticated;
