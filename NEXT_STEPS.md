# Leaderboard: do before merging or applying migrations

Status: DO NOT merge to master, DO NOT apply 20261482 / 20261483 to any remote database.

Known fixes needed (found in review, not yet done):
1. get_leaderboard / academy_weekly_leaderboard are marked stable but call academy_ensure_active_week_period(); a new week can return all-time points. Remove stable; no period means zero points.
2. Cursor pagination skips tied scores; use score < cursor_score or (score = cursor_score and student_id > cursor_student_id).
3. Course reviews: superadmin, teachers and school admins lose access (policy and get_academy_course_reviews only use the student visibility helper).
4. Visibility must use the narrower of the viewer's and target's school modes (school < region < global).
Also: honour p_period_id in academy_weekly_leaderboard, audit set_school_region, check direct select on academy_leaderboard_points, confirm nothing reads level_name from academy_leaderboard().

Order after fixes: review, apply to staging, test with two student accounts from different schools, then production, then merge and deploy.
