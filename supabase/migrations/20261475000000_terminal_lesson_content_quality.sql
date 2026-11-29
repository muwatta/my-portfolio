-- Correct terminal-course metadata and safety guidance in place. These edits
-- preserve lesson IDs and do not touch progress, submissions, or assessments.
with revisions(
  week_number,
  lesson_number,
  explanation,
  example,
  activity,
  skills,
  reflection
) as (
  values
    (
      1, 2,
      'The lesson terminal uses an in-memory virtual filesystem. ls lists the current virtual folder; ls / lists only the virtual lesson root and cannot inspect files on your computer.',
      'Run ls to list the current folder. Run ls / to list the root of this lesson sandbox, not your computer''s filesystem.',
      'Compare ls with ls /. Explain why / is only the root of this in-memory lesson sandbox.',
      null::jsonb,
      'What did ls show in the current folder, and how is the sandbox root different from a real computer''s root?'
    ),
    (
      2, 1,
      'mkdir means make directory. In this lesson terminal, it adds a folder to the temporary virtual filesystem. Create the parent folder before making a folder inside it.',
      'Run mkdir projects, then mkdir projects/day-one, then ls projects to confirm the new folder.',
      'Create projects and projects/day-one, then use ls to check each level.',
      jsonb_build_array('mkdir', 'directories', 'paths'),
      'Which folders did you create, and how did you check their locations?'
    ),
    (
      2, 2,
      'In this lesson terminal, touch creates a new empty virtual file and leaves existing files unchanged. On a real Unix-like system, touch also updates a file''s timestamp; it does not erase the file''s contents.',
      'Run touch ideas.txt, then ls to confirm it exists. Run touch notes.txt and check that the existing text is still there.',
      'Create ideas.txt and inspect it. Then run touch on notes.txt and verify its existing contents were not erased.',
      jsonb_build_array('touch', 'empty files', 'files'),
      'What happened when you touched a new file, and what happened to the existing file?'
    ),
    (
      2, 3,
      'A real shell commonly removes a named file without asking, and recovery may not be possible. This lesson terminal can remove only a file in its temporary in-memory workspace. Never copy a deletion command to a real device unless you understand exactly what it targets.',
      'Run rm scratch.txt, then run it again and read the error it prints.',
      'Remove scratch.txt in the lesson sandbox. Explain why the same command must be treated carefully on a real computer.',
      null::jsonb,
      'Which file did rm remove in the sandbox, and what extra risk exists when deleting files on a real computer?'
    )
)
update public.academy_lessons lesson
set content = (
  coalesce(lesson.content, '{}'::jsonb)
    || jsonb_build_object(
      'explanation', revisions.explanation,
      'paragraphs', jsonb_build_array(revisions.explanation),
      'examples', jsonb_build_array(revisions.example),
      'activities', jsonb_build_array(revisions.activity),
      'project', revisions.activity,
      'reflection', revisions.reflection
    )
    || case
      when revisions.skills is null then '{}'::jsonb
      else jsonb_build_object('skills', revisions.skills)
    end
)
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
join revisions on revisions.week_number = week.week_number
where lesson.week_id = week.id
  and lesson.lesson_number = revisions.lesson_number
  and course.slug = 'terminal-and-command-line';
