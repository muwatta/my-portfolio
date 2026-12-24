# Academy leaderboard scoped reads

## Data model

- `academy_leaderboard_settings.scope_type = platform` holds the one platform default.
- `academy_leaderboard_settings.scope_type = school` holds per-school overrides.
- `academy_schools.region_id` assigns a school to a region.
- `academy_student_school_history` records student school assignments.
- `academy_leaderboard_settings_audit` records leaderboard setting changes.

## Resolution order

1. A school override for the caller's school.
2. The single platform default.
3. `school` fallback.

A caller with no school is restricted to the caller's own row. Region mode includes only schools with the caller's non-null region. Region mode is school-only when the caller's school has no region.

## New scope

Add the scope mode to the database check constraints and resolution helper in one place, then add it to `effective_leaderboard_mode()` and `academy_leaderboard_student_is_visible()`. The client scope module reads `get_my_leaderboard_scope()` and should not contain scope decisions.
