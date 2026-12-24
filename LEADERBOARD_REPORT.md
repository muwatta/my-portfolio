# Leaderboard scoped reads report

## Commits

- `6008aa24849ae72b9df5f521327f569cb4cf8dc6` - `feat: add scoped leaderboard database reads`
- `35409f19b6bc8ae6496abd4b1ca7fd52401fb0ac` - `test: cover scoped leaderboard reads and admin controls`
- `276e3d016ebfaa3c53b1b0d319703934f0c651b3` - `feat: expose authenticated leaderboard scope read`
- `0b14ee61d9e6a7b594343fa16cf353ed50386d26` - `feat: add scoped leaderboard client and admin controls`

## Files changed

- `supabase/migrations/20261482000000_academy_leaderboard_scoped_reads_and_admin.sql`
- `supabase/migrations/20261483000000_academy_leaderboard_scope_read.sql`
- `supabase/tests/database/academy_leaderboard_scoped_reads.test.sql`
- `docs/academy-leaderboard-scoped-reads.md`
- `src/lib/leaderboardScope.js`
- `src/lib/academy.js`
- `src/pages/AcademyLeaderboard.jsx`
- `src/pages/AcademyLeaderboardSettings.jsx`
- `src/components/academy/CourseReviews.jsx`
- `src/components/academy/workspaceNavigation.js`
- `src/App.jsx`
- `src/__tests__/academy-leaderboard-scope.test.js`
- `src/__tests__/academy-course-reviews.test.js`
- `src/__tests__/mobile-friendliness.test.js`

## Migration application

Local apply command used for both migrations and the full local reset:

```bash
wsl -d Ubuntu --exec /bin/bash -lc 'cd /home/muwatta/projects/my-portfolio-leaderboard && supabase db reset --local'
```

The exact staging apply command (not executed) is:

```bash
supabase db push --linked
```

No remote, production, or linked project command was executed.

## Adversarial database attempts

The re-runnable SQL test at `supabase/tests/database/academy_leaderboard_scoped_reads.test.sql` passed.

- Student RPC read of another school in school mode: denied at result level; returned zero rows.
- Direct `SELECT` from `academy_leaderboard_standings`: failed with SQLSTATE `42501`.
- Region mode read from another region: returned zero rows.
- Region mode read from the same region: returned the same-region row.
- Platform global mode: returned visible rows, including other schools.
- Per-school override set to `school` with platform mode `global`: returned zero rows for another school.
- Non-superadmin `set_leaderboard_mode`: failed with SQLSTATE `42501`.
- No-school student RPC read: returned zero other-school rows and no global rows.
- Platform mode setting: audit row written and read through the superadmin settings RPC.
- Old `academy_weekly_leaderboard` compatibility wrapper: remained callable only where scoped; it returned zero out-of-scope rows.
- Old global `academy_leaderboard` wrapper: replaced by the scoped compatibility wrapper.
- Course review reads: restricted through `academy_leaderboard_student_is_visible(user_id)`.

## Verification

- `supabase db reset --local`: passed after the migration fixes.
- `supabase test db`: passed; all 3 SQL test files passed.
- `npm run build`: passed.
- `npm run lint`: passed.
- `npm test -- --run`: passed; 152 test files passed, 1 skipped; 1902 tests passed, 14 skipped.

## Child social safety interaction

This work did not change access rules for live rooms, live chat, voice notes, class membership, or direct messages.

- Live rooms remain governed by their existing 20261479000000 child-social-safety policies.
- Live chat and voice-note access remain governed by existing child-social-safety enrollment and membership checks.
- Class membership remains on the existing child-social-safety and LMS policies.
- Direct messages remain limited by existing child-social-safety account, consent, and school-admin rules.
- The leaderboard and course-review name masking is additive and independent; it does not broaden or weaken any 20261479000000 social surface.

## Decisions made without approval

- Region mode is school-only if the caller's school has no region.
- A caller with no school is restricted to the caller's own row.
- Cross-school names are shown as first name plus last initial.
- Own-school names are shown in full.
- A most-restrictive fallback of `school` mode is used if settings resolution is missing.
- Scope cache data is keyed by user and effective scope and old scope snapshots are discarded on scope change.
- Platform default changes and school override changes require a confirmation in the superadmin UI.
- The leaderboard and course-review table surfaces use server-side masking and scope helpers.

## Unresolved

- Staging/production migration was not applied and was not linked or pushed.
- No remote Supabase command was executed.
- The superadmin settings page depends on the deployed migrations granting and exposing the new RPCs.
