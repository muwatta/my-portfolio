drop trigger if exists academy_project_points
  on public.academy_project_progress;

drop function if exists public.academy_award_project_points();

revoke execute on function public.academy_complete_project_milestone(uuid, text)
  from authenticated;

delete from public.academy_leaderboard_points
where source_type = 'project';

notify pgrst, 'reload schema';
