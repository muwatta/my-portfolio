do $$
declare
  unit_questions jsonb := $questions$
  [
    {"title":"Convert millimetres to centimetres","instructions":"A measured part is 1450 mm long. How many centimetres is that?","choices":["145 cm","14.5 cm","1450 cm","1.45 cm"],"correct_answer":"145 cm","explanation":"There are 10 millimetres in a centimetre, so 1450 / 10 = 145 cm."},
    {"title":"Convert centimetres to metres","instructions":"A cable is 250 cm long. What is its length in metres?","choices":["2.5 m","25 m","0.25 m","2500 m"],"correct_answer":"2.5 m","explanation":"There are 100 centimetres in a metre, so 250 / 100 = 2.5 m."},
    {"title":"Convert millimetres to metres","instructions":"A board measures 1450 mm. Which calculation gives its length in metres?","choices":["1450 / 1000.0","1450 * 1000","1450 / 10","1450 + 1000"],"correct_answer":"1450 / 1000.0","explanation":"There are 1000 millimetres in a metre. Dividing by 1000.0 also preserves fractional metres."},
    {"title":"Choose the millimetre conversion factor","instructions":"How many millimetres make one centimetre?","choices":["10","100","1000","0.1"],"correct_answer":"10","explanation":"One centimetre contains 10 millimetres."},
    {"title":"Choose the centimetre conversion factor","instructions":"How many centimetres make one metre?","choices":["100","10","1000","0.01"],"correct_answer":"100","explanation":"One metre contains 100 centimetres."},
    {"title":"Convert a shorter measurement","instructions":"Convert 900 mm into centimetres.","choices":["90 cm","9 cm","9000 cm","0.9 cm"],"correct_answer":"90 cm","explanation":"Divide millimetres by 10 to get centimetres: 900 / 10 = 90."},
    {"title":"Convert millimetres to a fractional metre","instructions":"Convert 900 mm into metres.","choices":["0.9 m","9 m","90 m","0.09 m"],"correct_answer":"0.9 m","explanation":"Divide millimetres by 1000: 900 / 1000 = 0.9 m."},
    {"title":"Convert metres to centimetres","instructions":"A frame is 2.4 m wide. How many centimetres wide is it?","choices":["240 cm","24 cm","2400 cm","0.24 cm"],"correct_answer":"240 cm","explanation":"Multiply metres by 100 to convert to centimetres: 2.4 * 100 = 240."},
    {"title":"Convert centimetres to millimetres","instructions":"A sensor bracket is 75 cm long. What is that in millimetres?","choices":["750 mm","7.5 mm","75 mm","7500 mm"],"correct_answer":"750 mm","explanation":"Multiply centimetres by 10 to convert to millimetres: 75 * 10 = 750."},
    {"title":"Convert a decimal centimetre measurement","instructions":"Convert 3.2 cm to millimetres.","choices":["32 mm","3.2 mm","320 mm","0.32 mm"],"correct_answer":"32 mm","explanation":"There are 10 millimetres per centimetre, so 3.2 * 10 = 32 mm."},
    {"title":"Spot truncated integer division","instructions":"If millimetres is an int with value 1455, what value does millimetres / 10 produce when both operands are int?","choices":["145","145.5","146","A compile error"],"correct_answer":"145","explanation":"Integer division discards the fractional part before the result is assigned."},
    {"title":"Preserve a fractional conversion","instructions":"Which expression preserves the fractional result when converting an int millimetre value to centimetres?","choices":["millimetres / 10.0","millimetres / 10","millimetres % 10","millimetres - 10"],"correct_answer":"millimetres / 10.0","explanation":"Using a floating-point operand makes the division floating point, so a fractional centimetre value is retained."},
    {"title":"Use a suitable result type","instructions":"A conversion from millimetres to metres may produce 1.455 m. Which variable type can store the fractional part?","choices":["double","bool","char","int"],"correct_answer":"double","explanation":"A double stores fractional numeric values such as 1.455."},
    {"title":"Calculate the average reading","instructions":"Three readings are 1450, 620, and 890. What is their integer average?","choices":["986","987","2960","1480"],"correct_answer":"986","explanation":"Their total is 2960; integer division 2960 / 3 gives 986."},
    {"title":"Keep an average fractional","instructions":"Three measurements have total 2961. Which calculation can preserve an average of 987.0 or another fractional result when needed?","choices":["Convert the total or divisor to double before dividing","Store the result in bool","Use remainder (%) instead of division","Divide two int values and assign afterward to double"],"correct_answer":"Convert the total or divisor to double before dividing","explanation":"The division itself must use floating-point arithmetic; assigning a truncated integer result to double cannot restore lost decimals."},
    {"title":"Print the correct unit label","instructions":"A variable named centimetres contains 145. What unit should follow its value in a clear output message?","choices":["cm","mm","m","kg"],"correct_answer":"cm","explanation":"The label should match the variable's unit: centimetres are written as cm."},
    {"title":"Convert using two stages","instructions":"To convert millimetres to metres through centimetres, which sequence is correct?","choices":["Divide by 10, then divide by 100","Multiply by 10, then multiply by 100","Divide by 100, then multiply by 10","Add 10, then add 100"],"correct_answer":"Divide by 10, then divide by 100","explanation":"First convert millimetres to centimetres by dividing by 10, then centimetres to metres by dividing by 100."},
    {"title":"Convert metres to millimetres","instructions":"A robot chassis is 1.75 m long. How many millimetres is that?","choices":["1750 mm","175 mm","17.5 mm","17500 mm"],"correct_answer":"1750 mm","explanation":"Multiply metres by 1000: 1.75 * 1000 = 1750 mm."},
    {"title":"Convert a large millimetre value","instructions":"Convert 2400 mm into metres.","choices":["2.4 m","24 m","0.24 m","240 m"],"correct_answer":"2.4 m","explanation":"Divide millimetres by 1000 to get metres: 2400 / 1000 = 2.4."},
    {"title":"Convert a fractional centimetre","instructions":"Convert 63.5 cm into millimetres.","choices":["635 mm","63.5 mm","6.35 mm","6350 mm"],"correct_answer":"635 mm","explanation":"Multiply centimetres by 10: 63.5 * 10 = 635 mm."},
    {"title":"Use a named conversion factor","instructions":"Why might a programmer define a named constant for millimetres per centimetre?","choices":["It makes the conversion factor clear and easier to update","It changes integer division into multiplication automatically","It removes the need to choose variable types","It makes the sensor read a different value"],"correct_answer":"It makes the conversion factor clear and easier to update","explanation":"A named constant documents what the number means and avoids unexplained values in calculations."},
    {"title":"Compare two measurement readings","instructions":"A sensor reports 900 mm and another reports 1 m. Which statement is correct?","choices":["900 mm is shorter than 1 m","900 mm is longer than 1 m","They are equal","They cannot be compared"],"correct_answer":"900 mm is shorter than 1 m","explanation":"1 m equals 1000 mm, and 900 mm is less than 1000 mm."},
    {"title":"Calculate a conversion output","instructions":"If millimetres is 900 and centimetres is calculated with millimetres / 10, what centimetre value should be printed?","choices":["90","9","9000","0.9"],"correct_answer":"90","explanation":"900 divided by 10 equals 90 centimetres."},
    {"title":"Detect a unit-label mistake","instructions":"A calculation converts 1450 mm to 145. Which output label matches the result?","choices":["145 cm","145 m","145 mm","145 kg"],"correct_answer":"145 cm","explanation":"Dividing 1450 millimetres by 10 produces 145 centimetres."},
    {"title":"Check a conversion by hand","instructions":"A program reports that 900 mm equals 9 cm. What is the likely arithmetic mistake?","choices":["It divided by 100 instead of 10","It multiplied by 10 instead of dividing","It added 1000","It used a bool variable"],"correct_answer":"It divided by 100 instead of 10","explanation":"Millimetres convert to centimetres by dividing by 10, so 900 mm is 90 cm."}
  ]$questions$::jsonb;
begin
  update public.academy_lesson_activities activity
  set status = 'archived',
      required_for_completion = false
  from public.academy_exercises exercise
  join public.academy_lessons lesson on lesson.id = exercise.lesson_id
  join public.academy_weeks weeks on weeks.id = lesson.week_id
  join public.academy_courses course on course.id = weeks.course_id
  where activity.kind = 'practice'
    and activity.ref_id = exercise.id
    and course.slug = 'cpp-embedded-robotics'
    and weeks.week_number = 2
    and lesson.lesson_number = 4
    and exercise.title = 'Week 2 · Lesson 4 · Include the threshold';

  update public.academy_exercises exercise
  set published = false,
      status = 'archived'
  from public.academy_lessons lesson
  join public.academy_weeks weeks on weeks.id = lesson.week_id
  join public.academy_courses course on course.id = weeks.course_id
  where exercise.lesson_id = lesson.id
    and course.slug = 'cpp-embedded-robotics'
    and weeks.week_number = 2
    and lesson.lesson_number = 4
    and exercise.title = 'Week 2 · Lesson 4 · Include the threshold'
    and exercise.practice_session_id is null;

  insert into public.academy_exercises (
    lesson_id, title, instructions, starter_code, difficulty,
    expected_concepts, hints, explanation, question_type, choices,
    correct_answer, attempt_limit, published, status, sort_order
  )
  select
    lesson.id,
    format('Week 2 · Lesson 4 · %s', question.title),
    question.instructions,
    '',
    'beginner',
    array['Week 2', 'unit conversion', 'variables', 'arithmetic'],
    array['Track the unit at each step.', 'Check whether the calculation preserves any fractional part.'],
    question.explanation,
    'multiple_choice',
    question.choices,
    question.correct_answer,
    3,
    true,
    'published',
    row_number() over (order by question.title)
  from public.academy_lessons lesson
  join public.academy_weeks weeks on weeks.id = lesson.week_id
  join public.academy_courses course on course.id = weeks.course_id
  join jsonb_to_recordset(unit_questions) as question(
    title text,
    instructions text,
    choices jsonb,
    correct_answer text,
    explanation text
  ) on true
  where course.slug = 'cpp-embedded-robotics'
    and weeks.week_number = 2
    and lesson.lesson_number = 4
    and lesson.title = 'Drill: Unit Conversion'
    and lesson.published
    and lesson.status = 'published'
    and not exists (
      select 1
      from public.academy_exercises existing
      where existing.lesson_id = lesson.id
        and existing.title = format(
          'Week 2 · Lesson 4 · %s',
          question.title
        )
    );

  insert into public.academy_lesson_activities (
    lesson_id, kind, ref_id, title, points, status, sort_order,
    required_for_completion
  )
  select
    exercise.lesson_id,
    'practice',
    exercise.id,
    exercise.title,
    5,
    'published',
    exercise.sort_order,
    true
  from public.academy_exercises exercise
  join public.academy_lessons lesson on lesson.id = exercise.lesson_id
  join public.academy_weeks weeks on weeks.id = lesson.week_id
  join public.academy_courses course on course.id = weeks.course_id
  where course.slug = 'cpp-embedded-robotics'
    and weeks.week_number = 2
    and lesson.lesson_number = 4
    and exercise.title like 'Week 2 · Lesson 4 · %'
    and exercise.published
    and exercise.status = 'published'
    and exercise.practice_session_id is null
  on conflict (lesson_id, kind, ref_id) do update
  set title = excluded.title,
      points = excluded.points,
      status = excluded.status,
      sort_order = excluded.sort_order,
      required_for_completion = excluded.required_for_completion;
end;
$$;

notify pgrst, 'reload schema';
