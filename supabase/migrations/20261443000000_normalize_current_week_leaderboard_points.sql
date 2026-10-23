update public.academy_leaderboard_points points
set points = case
  when points.source_type = 'lesson' then 5
  when points.source_type = 'practice' then 2
end
where points.period_id = (
  select period.id
  from public.academy_leaderboard_periods period
  where period.status = 'active'
    and period.starts_at <= now()
    and period.ends_at > now()
  order by period.starts_at desc
  limit 1
)
  and points.verification_status = 'verified'
  and (
    (points.source_type = 'lesson' and points.points <> 5)
    or (points.source_type = 'practice' and points.points <> 2)
  );

notify pgrst, 'reload schema';
