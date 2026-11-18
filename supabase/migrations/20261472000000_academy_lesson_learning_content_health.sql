-- Ensure every published lesson has an explanation, a clear goal, a worked
-- activity, and a way to check understanding.
update public.academy_lessons lesson
set content = (
  case
    when jsonb_typeof(lesson.content) = 'object' then lesson.content
    else '{}'::jsonb
  end
) || jsonb_build_object(
  'goal',
    coalesce(
      nullif(btrim(lesson.content ->> 'goal'), ''),
      'By the end of this lesson, you can ' ||
        coalesce(
          nullif(array_to_string(lesson.objectives, '; '), ''),
          lower(lesson.title)
        ) || '.'
    ),
  'explanation',
    coalesce(
      nullif(btrim(lesson.content ->> 'explanation'), ''),
      case
        when jsonb_typeof(lesson.content -> 'paragraphs') = 'array' then
          nullif(array_to_string(
            array(
              select jsonb_array_elements_text(lesson.content -> 'paragraphs')
            ),
            ' '
          ), '')
        else null
      end,
      'This lesson focuses on ' || lower(lesson.title) || '. ' ||
        coalesce(
          nullif(array_to_string(lesson.objectives, '; '), ''),
          nullif(btrim(week.description), ''),
          nullif(btrim(week.title), ''),
          'the course topic'
        ) || '.'
    ),
  'examples',
    case
      when jsonb_typeof(lesson.content -> 'examples') = 'array' then
        case
          when jsonb_array_length(lesson.content -> 'examples') > 0
            then lesson.content -> 'examples'
          else '[]'::jsonb
        end
      when nullif(btrim(lesson.content ->> 'starter_code'), '') is not null
        then jsonb_build_array(lesson.content ->> 'starter_code')
      else '[]'::jsonb
    end,
  'activities',
    case
      when jsonb_typeof(lesson.content -> 'activities') = 'array' then
        case
          when jsonb_array_length(lesson.content -> 'activities') > 0
            then lesson.content -> 'activities'
          else jsonb_build_array(
            'Practise the lesson objective: ' ||
              coalesce(
                nullif(array_to_string(lesson.objectives, '; '), ''),
                lesson.title
              ) || '. Run or review your work and explain the result.'
          )
        end
      when nullif(btrim(lesson.content ->> 'practical_exercise'), '') is not null
        then jsonb_build_array(lesson.content ->> 'practical_exercise')
      when nullif(btrim(lesson.content ->> 'project'), '') is not null
        then jsonb_build_array(lesson.content ->> 'project')
      else jsonb_build_array(
        'Practise the lesson objective: ' ||
          coalesce(
            nullif(array_to_string(lesson.objectives, '; '), ''),
            lesson.title
          ) || '. Run or review your work and explain the result.'
      )
    end,
  'hints',
    case
      when jsonb_typeof(lesson.content -> 'hints') = 'array' then
        case
          when jsonb_array_length(lesson.content -> 'hints') > 0
            then lesson.content -> 'hints'
          else jsonb_build_array(
            'Start with the example or starter code, then change one thing at a time.',
            'Test a normal case and an edge case, and compare the result with your prediction.'
          )
        end
      else jsonb_build_array(
        'Start with the example or starter code, then change one thing at a time.',
        'Test a normal case and an edge case, and compare the result with your prediction.'
      )
    end,
  'reflection',
    coalesce(
      nullif(btrim(lesson.content ->> 'reflection'), ''),
      'What did you learn about ' || lower(lesson.title) ||
        ', and how did you check that your result was correct?'
    ),
  'verification',
    case
      when jsonb_typeof(lesson.content -> 'verification') = 'array' then
        case
          when jsonb_array_length(lesson.content -> 'verification') > 0
            then lesson.content -> 'verification'
          else jsonb_build_array(
            'Check that your work demonstrates the lesson objective.',
            'Explain the result and one test you used to verify it.'
          )
        end
      else jsonb_build_array(
        'Check that your work demonstrates the lesson objective.',
        'Explain the result and one test you used to verify it.'
      )
    end
)
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
where lesson.week_id = week.id
  and lesson.published
  and lesson.status = 'published';

notify pgrst, 'reload schema';
