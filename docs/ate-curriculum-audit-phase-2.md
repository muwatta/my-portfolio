# ATE Curriculum Audit — Phase 2 Checkpoint

**Status:** Incomplete — production lesson rows cannot be retrieved with the
current Supabase query path. Thirty-three source-backed lesson records have
targeted corrections in repository migrations; no production records have
been changed.
**Checked:** 2026-11-29

This checkpoint records what could be verified without overstating the audit.
It is not a lesson-level quality sign-off.

## Live catalogue visible to the anonymous client

A read-only PostgREST request to `academy_courses` returned two rows
(`Content-Range: 0-1/2`). Both were published and active.

| Course ID | Course | Duration | Published lessons inspected | Status |
|---|---|---:|---:|---|
| `33ddcdb3-e3e0-4d22-b28f-431693d10666` | Python for AI and Machine Learning | 12 weeks | Unknown | Blocked: lesson rows and IDs are not visible |
| `86af9cc1-f3fc-4b3c-b821-03c737106f27` | C++ & Embedded Systems | 24 weeks | Unknown | Blocked: lesson rows and IDs are not visible |

`Terminal and Command Line Basics` was not present in the anonymous published
catalogue response. Its existence or status in the production database could
not be determined from that response.

## Access and integrity verification

- Anonymous reads of `academy_weeks` and `academy_lessons` returned successful
  responses with `Content-Range: */0`. This is the number of rows visible to
  this client, **not evidence that the tables are empty**.
- A repeat of direct anonymous REST `select=*` reads confirmed 2 course rows,
  0 visible week rows, and 0 visible lesson rows. These remain RLS/client
  visibility results, not database emptiness or production lesson counts.
- Reading `academy_exercises` returned HTTP 401.
- Anonymous reads of `academy_assignments` and `academy_lesson_activities`
  exposed no rows. Their actual counts and relationships remain unverified.
- The Supabase CLI is authenticated and its project list matches the configured
  project (`ivhzltzztwborkssslgk`, `ACTIVE_HEALTHY`). No service-role key or
  direct database URL is configured.
- The linked SQL query command completed but returned an empty row object for
  even `SELECT 1`; the returned aggregate values therefore could not be trusted
  or used to identify lesson records. A temporary download attempt for a newer
  CLI timed out, so this output issue remains unresolved.
- No curriculum export was added to the workspace.
- Student enrolments, progress, completed lessons, submissions, grades, RLS
  behavior for authenticated users, and write permissions were not inspected.
- No production records were changed.

## Local source corrections

These are source-backed lesson records, not verified production rows. Their
existing production IDs remain unknown.

| Course | Local lesson records reviewed/corrected | Corrections |
|---|---:|---|
| Python for AI and Machine Learning | 5 | Week 6 now loads a CSV and uses fictional data; week 7 demonstrates Pandas, NumPy, and labeled Matplotlib output; weeks 9–11 have complete synthetic train/test examples aligned to their objectives instead of import-only or empty-list starters. |
| Terminal and Command Line Basics | 4 | Corrected sandbox-root explanation, removed `undefined` skills, clarified `touch`, and added real-shell deletion-risk guidance. |
| C++ & Embedded Systems | 24 lesson-one records | Aligned each week's first explanation and example to the current 24-week plan, correcting stale topics that had followed a previous syllabus. Updated only content JSON; hardware variants, wiring, and physical expected behavior remain specialist-unverified. |

No whole course was marked complete or any production lesson marked
satisfactory. The source migrations make targeted content-only updates,
without changing lesson identifiers or modifying progress, submissions,
grades, or assessment rows.

The Python practice editor previously returned only stdout, so the week 7
Matplotlib chart could not be seen in the application. The worker now captures
up to three figures as PNG images and the editor renders them responsively.
This fixes the local lesson experience; it does not verify the production lesson
row or count as a production lesson correction.

## Required live checklist and unresolved counts

The checklist keyed by existing lesson ID cannot be populated until lesson
rows and their IDs are returned by an authorized read path. No production
lesson is marked reviewed or corrected. Actual production totals for weeks,
lessons, exercises, assignments, progress, and course relationships remain
unknown.

| Course | Live course row | Local migration evidence | Production lesson checklist |
|---|---|---|---|
| Python for AI and Machine Learning | Visible; ID `33ddcdb3-e3e0-4d22-b28f-431693d10666`; 12 weeks | 12-week course; exact lesson count unverified | Blocked — lesson IDs unavailable |
| C++ & Embedded Systems | Visible; ID `86af9cc1-f3fc-4b3c-b821-03c737106f27`; 24 weeks | 96 published core lessons in migration assertions; hardware portion needs specialist review | Blocked — lesson IDs unavailable |
| Terminal and Command Line Basics | Not visible in the anonymous catalogue | 25 lesson records in course migration | Blocked — production course/lesson IDs and status unknown |

The local C++ plan has 72 lesson slots across weeks 7–24 where physical
hardware behavior is involved; these are not counted as production records.
For these slots, board compatibility, wiring, pins, electrical limits, and
expected behavior have not been independently specialist-verified.

## Local validation

- Full Vitest suite after the source corrections and chart-rendering fix:
  **143 files passed, 1 skipped; 1,851 tests passed, 14 skipped**.
- Focused C++ curriculum regression tests: **1 file passed; 4 tests passed**.
- Nine standard C++ examples (weeks 1–6, 16, 21, and 22) compiled with
  `g++ -std=c++17 -Wall -Wextra -Werror` and ran successfully. This does not
  validate board-specific sketches or physical hardware behavior.
- The new SQL migration body parsed and executed against the local Supabase
  schema within a rollback-only transaction. No local or production data was
  retained or changed by this check.
- Focused lesson and migration tests: **3 files passed; 51 tests passed**.
- Python example syntax check: **10 snippets compiled successfully**. The
  optional scientific packages are loaded by the browser worker; they are not
  installed in this WSL Python environment, so their runtime outputs were not
  executed locally.
- `npm run build`: **passed**, including blog generation, sitemap generation,
  Vite production build, and prerendering. Existing Vite/esbuild deprecation
  and chunk-size warnings remain.
- ESLint on the Python worker/editor and their tests: **passed**.
- These checks validate the local application and migration tests only; they
  do not validate production lesson content or student-data integrity.

## To resume the lesson audit

Provide a secure, authenticated database access path with read access to course,
week, lesson, exercise, assignment/activity, and progress relationship metadata.
For repairs, provide a separately authorized write path using the platform's
existing RLS/admin workflow or reviewed targeted migrations. Do not send secrets
in chat. Once access is available, export the actual lesson IDs and content,
populate this checklist one row per lesson, review and correct deficient rows,
then verify student progress and assessment relationships before marking any
course complete.
