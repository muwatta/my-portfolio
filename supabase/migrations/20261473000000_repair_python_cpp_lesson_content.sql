-- Repair lesson-one content that was overwritten with unrelated capstone
-- material. Keep this as a forward migration so published learner progress
-- and lesson IDs remain untouched.

with curriculum(
  week_number,
  lesson_title,
  slug,
  objectives,
  goal,
  skills,
  project,
  explanation,
  examples,
  activities,
  starter_code
) as (
  values
    (1, 'Session 1: What Is Programming? Your First Lines of Python', 'week-1-starting-to-code',
      array['Explain what a computer program is', 'Explain what Python is', 'Write, run, and comment a Python program'],
      'Write, save, and run a working Python program.',
      '["print","comments","variables","data types","input"]'::jsonb,
      'About Me and Mini Calculator',
      'A program is a precise set of instructions. Python lets you describe those instructions in a readable way.',
      jsonb_build_array(E'name = ''Ada''\nage = 13\nprint(f''Hello, {name}!'')\nprint(f''Next year: {age + 1}'')'),
      jsonb_build_array('Change the name and age.', 'Add a variable for your favourite subject.', 'Rewrite the output as one sentence.'),
      E'name = ''Your name''\nage = 13\n\nprint(''Hello, '' + name)\nprint(''You are'', age, ''years old.'')'),
    (2, 'Making Decisions with Python', 'week-2-making-decisions',
      array['Use operators and comparisons', 'Write if, elif, and else branches', 'Use logical operators'],
      'Write branching programs that make decisions.',
      '["operators","comparisons","if","elif","else","logical operators"]'::jsonb,
      'Pass or Fail and Weather Advisor',
      'Conditions let a program choose what to do. Comparisons produce True or False, which an if statement can use.',
      jsonb_build_array(E'score = 72\nif score >= 50:\n    print(''Pass'')\nelse:\n    print(''Try again'')'),
      jsonb_build_array('Test three different scores.', 'Add a distinction message for scores of 75 or more.', 'Use and to check two conditions.'),
      E'temperature = 28\n\nif temperature > 30:\n    print(''Fan on'')\nelse:\n    print(''Fan off'')'),
    (3, 'Repeating and Organizing Data', 'week-3-repeating-and-organizing-data',
      array['Use for and while loops', 'Work with lists and indexes', 'Summarize a list of numbers'],
      'Process a collection of values with loops.',
      '["for loops","while loops","lists","indexing","basic debugging"]'::jsonb,
      'Class Score Tracker',
      'Loops repeat a useful instruction. Lists keep related values together so a program can process them one at a time.',
      jsonb_build_array(E'scores = [60, 75, 82]\nfor score in scores:\n    print(score)'),
      jsonb_build_array('Add two more scores.', 'Calculate the total with a loop.', 'Print only scores greater than 70.'),
      E'scores = [60, 75, 82]\n\nfor score in scores:\n    print(''Score:'', score)'),
    (4, 'Reusable Code and Dictionaries', 'week-4-reusable-code-and-dictionaries',
      array['Define and call functions', 'Use parameters and return values', 'Store labeled data in dictionaries'],
      'Write reusable functions and represent records with dictionaries.',
      '["functions","parameters","return values","dictionaries"]'::jsonb,
      'Student Record program',
      'Functions give a name to a reusable idea. Dictionaries keep related labels and values together.',
      jsonb_build_array(E'def greet(name):\n    return f''Hello, {name}''\n\nstudent = {''name'': ''Ada'', ''level'': 1}\nprint(greet(student[''name'']))'),
      jsonb_build_array('Add a second dictionary field.', 'Create a function that returns a total.', 'Call the function with two different values.'),
      E'def welcome(name):\n    return ''Welcome, '' + name\n\nstudent = {''name'': ''Your name'', ''level'': 1}\nprint(welcome(student[''name'']))'),
    (5, 'Files, Errors, and Review', 'week-5-files-and-errors',
      array['Read and write text files', 'Handle simple exceptions', 'Review core Python skills'],
      'Build a program that saves data, loads it, and handles a simple error.',
      '["reading files","writing files","exception handling"]'::jsonb,
      'Save and Load Scores',
      'Files allow a program to keep information after it stops. Exceptions let us respond to problems instead of crashing without an explanation.',
      jsonb_build_array(E'try:\n    with open(''scores.txt'') as file:\n        print(file.read())\nexcept FileNotFoundError:\n    print(''No scores file yet.'')'),
      jsonb_build_array('Create a text file and read it.', 'Handle a missing file.', 'Save one new score.'),
      E'try:\n    with open(''notes.txt'') as file:\n        print(file.read())\nexcept FileNotFoundError:\n    print(''Create notes.txt first.'')'),
    (6, 'Meet Your Data with Pandas', 'week-6-meet-your-data',
      array['Explain datasets, rows, columns, features, and labels', 'Load a CSV with Pandas', 'Describe the shape and columns of a dataset'],
      'Load and inspect a small CSV dataset.',
      '["datasets","rows","columns","features","labels","CSV","Pandas"]'::jsonb,
      'Load and explore class attendance or exam scores',
      'A dataset is organised information. Before analysing it, inspect its rows, columns, features, and labels.',
      jsonb_build_array(E'import pandas as pd\ndata = pd.DataFrame({''score'': [7, 8, 10]})\nprint(data.head())\nprint(data.describe())'),
      jsonb_build_array('Identify a possible feature and target.', 'Add a column to the DataFrame.', 'Print the column names.'),
      E'import pandas as pd\n\ndata = pd.DataFrame({\n    ''score'': [7, 8, 10],\n    ''practice_hours'': [1, 2, 4],\n})\nprint(data)'),
    (7, 'Exploring Data with NumPy and Charts', 'week-7-exploring-data',
      array['Use basic Pandas and NumPy operations', 'Compute simple averages', 'Create a simple Matplotlib chart'],
      'Explore a dataset and communicate a pattern with a chart.',
      '["Pandas","NumPy","Matplotlib","averages","charts"]'::jsonb,
      'Build a chart from real data',
      'Charts help us notice patterns. NumPy and Pandas make it easier to calculate and compare values.',
      jsonb_build_array(E'import matplotlib.pyplot as plt\nhours = [1, 2, 4]\nscores = [7, 8, 10]\nplt.plot(hours, scores)\nplt.show()'),
      jsonb_build_array('Change one value and observe the pattern.', 'Calculate the average score.', 'Add a chart title.'),
      E'import matplotlib.pyplot as plt\n\nhours = [1, 2, 4]\nscores = [7, 8, 10]\nplt.plot(hours, scores)\nplt.title(''Practice and scores'')\nplt.show()'),
    (8, 'What Is AI and Machine Learning, Really?', 'week-8-what-is-ai-and-machine-learning',
      array['Explain traditional programming and machine learning', 'Distinguish features from targets', 'Explain training, testing, prediction, and overfitting'],
      'Explain what a model is in plain language.',
      '["model","training","prediction","feature","target","classification","regression","accuracy","overfitting"]'::jsonb,
      'Human as a Model unplugged activity',
      'Machine learning uses examples to learn a pattern. Features are inputs, and a target is the value we want to predict.',
      jsonb_build_array(E'features = [[1], [2], [4]]\ntargets = [7, 8, 10]\nprint(''Features:'', features)\nprint(''Targets:'', targets)'),
      jsonb_build_array('Name two possible features for a school dataset.', 'Explain the difference between training and testing.', 'Describe one way a model can overfit.'),
      E'features = [[1], [2], [4]]\ntargets = [7, 8, 10]\n\nprint(''Features:'', features)\nprint(''Targets:'', targets)'),
    (9, 'Your First Machine-Learning Model', 'week-9-your-first-model',
      array['Split data into training and testing sets', 'Train a scikit-learn model', 'Test accuracy and make a prediction'],
      'Train, test, and use a real scikit-learn model with guidance.',
      '["scikit-learn","train_test_split","fit","predict","accuracy"]'::jsonb,
      'Guided classification using a student or Iris dataset',
      'A first model follows a repeatable workflow: choose data, split it, train, test, and make a prediction.',
      jsonb_build_array('from sklearn.model_selection import train_test_split' || E'\n' || 'from sklearn.tree import DecisionTreeRegressor'),
      jsonb_build_array('Identify the feature and target.', 'Change the test size.', 'Compare a prediction with the real value.'),
      E'from sklearn.model_selection import train_test_split\nfrom sklearn.tree import DecisionTreeRegressor\n\nfeatures = [[1], [2], [4], [5]]\ntargets = [7, 8, 10, 11]\nmodel = DecisionTreeRegressor(random_state=1)\nmodel.fit(features, targets)\nprint(model.predict([[3]]))'),
    (10, 'Build With Less Help', 'week-10-build-with-less-help',
      array['Choose features and a target', 'Evaluate a model', 'Adapt a guided workflow to a new dataset'],
      'Adapt the Week 9 workflow to a new problem with less guidance.',
      '["features","target","evaluation","experimentation"]'::jsonb,
      'Guided-but-lighter classification or regression project',
      'Good engineers change one thing at a time, test it, and explain what changed.',
      '[]'::jsonb,
      jsonb_build_array('Choose a new feature.', 'Try a different model setting.', 'Record one result and one limitation.'),
      E'data = {''hours'': [1, 2, 4, 5], ''scores'': [7, 8, 10, 11]}\n\nprint(''Start with a question about this data.'')'),
    (11, 'Your Own AI/ML Project', 'week-11-your-own-project',
      array['Build and debug an independent project', 'Use the full data-to-prediction pipeline', 'Explain and present project decisions'],
      'Build, explain, and present a small machine-learning project independently.',
      '["problem definition","data preparation","model training","testing","debugging","presentation"]'::jsonb,
      'Independent final project',
      'A final project combines the complete workflow: define a question, prepare data, train and test a model, then communicate the result.',
      '[]'::jsonb,
      jsonb_build_array('Write your project question.', 'Name your features and target.', 'Plan how you will test the result.', 'Prepare a short demonstration.'),
      E'project_question = ''What would I like to predict?''\nfeatures = []\ntarget = []\n\nprint(project_question)')
)
update public.academy_lessons lesson
set title = curriculum.lesson_title,
    slug = curriculum.slug,
    objectives = curriculum.objectives,
    content = (
      coalesce(lesson.content, '{}'::jsonb)
        - array[
          'paragraphs', 'challenge', 'reflection', 'hints',
          'weekly_plan', 'weekly_minutes'
        ]::text[]
    ) || jsonb_build_object(
      'goal', curriculum.goal,
      'skills', curriculum.skills,
      'project', curriculum.project,
      'explanation', curriculum.explanation,
      'examples', curriculum.examples,
      'activities', curriculum.activities,
      'starter_code', curriculum.starter_code
    )
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
join curriculum on curriculum.week_number = week.week_number
where lesson.week_id = week.id
  and course.slug = 'python-for-ai-machine-learning'
  and lesson.lesson_number = 1;

-- Rebuild the generated objective checks from the restored lesson metadata.
with lesson_context as (
  select
    lesson.id as lesson_id,
    lesson.title as lesson_title,
    lesson.objectives,
    coalesce(nullif(lesson.objectives[1], ''), lesson.title) as primary_objective,
    coalesce(
      nullif(lesson.content ->> 'goal', ''),
      nullif(lesson.objectives[1], ''),
      lesson.title
    ) as lesson_goal,
    course.id as course_id,
    week.week_number,
    lesson.lesson_number
  from public.academy_lessons lesson
  join public.academy_weeks week on week.id = lesson.week_id
  join public.academy_courses course on course.id = week.course_id
  where course.slug = 'python-for-ai-machine-learning'
    and week.week_number between 1 and 11
    and lesson.lesson_number = 1
    and lesson.published
    and lesson.status = 'published'
),
lesson_choices as (
  select
    context.*,
    array_prepend(
      context.primary_objective,
      array(
        select distinct candidate.objective
        from public.academy_lessons other
        join public.academy_weeks other_week on other_week.id = other.week_id
        cross join lateral unnest(other.objectives) as candidate(objective)
        where other_week.course_id = context.course_id
          and other.id <> context.lesson_id
          and other.published
          and other.status = 'published'
          and nullif(candidate.objective, '') is not null
          and candidate.objective <> context.primary_objective
        order by candidate.objective
        limit 3
      )
    ) as objective_choices,
    array_prepend(
      context.lesson_goal,
      array(
        select distinct coalesce(
          nullif(other.content ->> 'goal', ''),
          nullif(other.objectives[1], ''),
          other.title
        ) as goal
        from public.academy_lessons other
        join public.academy_weeks other_week on other_week.id = other.week_id
        where other_week.course_id = context.course_id
          and other.id <> context.lesson_id
          and other.published
          and other.status = 'published'
          and coalesce(
            nullif(other.content ->> 'goal', ''),
            nullif(other.objectives[1], ''),
            other.title
          ) <> context.lesson_goal
        order by goal
        limit 3
      )
    ) as goal_choices,
    (
      select coalesce(
        nullif(other.content ->> 'goal', ''),
        nullif(other.objectives[1], ''),
        other.title
      )
      from public.academy_lessons other
      join public.academy_weeks other_week on other_week.id = other.week_id
      where other_week.course_id = context.course_id
        and other.id <> context.lesson_id
        and other.published
        and other.status = 'published'
        and coalesce(
          nullif(other.content ->> 'goal', ''),
          nullif(other.objectives[1], ''),
          other.title
        ) <> context.lesson_goal
      order by abs(other_week.week_number - context.week_number),
        abs(other.lesson_number - context.lesson_number)
      limit 1
    ) as another_lesson_goal
  from lesson_context context
),
lesson_questions as (
  select
    context.lesson_id,
    question.question_number,
    format('Lesson objective check %s: %s', question.question_number, question.title) as title,
    question.instructions,
    question.choices,
    question.correct_answer,
    question.explanation
  from lesson_choices context
  cross join lateral (
    values
      (
        1,
        'Lesson check: objective',
        format('Which statement matches a learning objective for "%s"?', context.lesson_title),
        to_jsonb(context.objective_choices),
        context.primary_objective,
        'This option is taken from this lesson''s published learning objectives.'
      ),
      (
        2,
        'Lesson check: goal',
        format('Which statement best describes the goal of "%s"?', context.lesson_title),
        to_jsonb(context.goal_choices),
        context.lesson_goal,
        'This is the goal supplied with this lesson''s content.'
      ),
      (
        3,
        'Lesson check: compare goals',
        format(
          'True or false: the goal of "%s" is "%s".',
          context.lesson_title,
          context.another_lesson_goal
        ),
        '["true", "false"]'::jsonb,
        'false',
        'That goal belongs to a different lesson in the Python course.'
      )
  ) as question(
    question_number, title, instructions, choices, correct_answer, explanation
  )
  where context.another_lesson_goal is not null
)
update public.academy_exercises exercise
set title = question.title,
    instructions = question.instructions,
    choices = question.choices,
    correct_answer = question.correct_answer,
    explanation = question.explanation
from lesson_questions question
where exercise.lesson_id = question.lesson_id
  and exercise.title like format('Lesson objective check %s:%%', question.question_number);

-- Restore C++ first-lesson explanations and replace every remaining field that
-- may have come from the unrelated Python capstone object.
update public.academy_lessons lesson
set content = (
  coalesce(lesson.content, '{}'::jsonb)
    - array[
      'paragraphs', 'challenge', 'reflection', 'hints', 'weekly_plan',
      'weekly_minutes', 'starter_code', 'examples', 'activities', 'skills',
      'project', 'explanation'
    ]::text[]
) || jsonb_build_object(
  'goal',
    'By the end of this lesson, you can ' ||
      coalesce(nullif(array_to_string(lesson.objectives, '; '), ''), lesson.title) || '.',
  'explanation',
    case week.week_number
      when 1 then 'Before writing code, engineers think like programmers: they break real problems into hardware, software, and the precise steps called algorithms.'
      when 2 then 'Variables are named boxes that hold values. In C++ every box has a type that decides what it can store and how much memory it uses — critical when a microcontroller has very little RAM.'
      when 3 then 'Programs do different things in different situations. Conditions branch the program: if a sensor is dark, switch the light on; otherwise leave it off.'
      when 4 then 'Loops repeat instructions a controlled number of times. Embedded programs loop constantly — Arduino''s own loop() restarts forever so the robot senses and reacts continuously.'
      when 5 then 'A function is a named block of reusable instructions. Good functions do one job, take inputs as parameters, and return a result — keeping big programs readable.'
      when 6 then 'Arrays hold many values of the same type in one variable, indexed from 0. Loops and arrays belong together: the loop visits every index so the program can process the whole collection.'
      when 7 then 'An Arduino program has two compulsory functions: setup() runs once to configure pins, and loop() runs forever so the program keeps sensing and reacting.'
      when 8 then 'Analog sensors return a continuous range instead of a simple on/off. analogRead() returns 0 to 1023; the skill is turning that number into a sensible hardware decision.'
      when 9 then 'Every robotics behaviour follows the pattern SENSE → THINK → ACT: read a sensor, decide, then move. Mastering each sensor type lets you build any of the course''s projects.'
      when 10 then 'Actuators are the "ACT" in SENSE → THINK → ACT: they produce motion, sound, or switching. Connecting them safely is the most important engineering habit you will build.'
      when 11 then 'This first applied automation project waters a plant automatically: a soil-moisture sensor feeds the decision and a relay-controlled pump does the watering.'
      when 12 then 'This project turns the servo skills from Level 10 into a timing-based system: at set times of day, open the feeder gate so pellets fall, then close it again.'
      when 13 then 'A 2WD robot combines two driven wheels and a free-rolling wheel or ball caster. The Arduino controls each motor through a driver, and movement is built from four primitives: forward, reverse, left, and right turns.'
      when 14 then 'Assembling and debugging the physical chassis is where theory meets reality: two motors, one driver, batteries, and spinning wheels that must all behave.'
      when 15 then 'A remote-controlled robot is a sensor input (the controller), a decision stage (mapping commands), and the movement functions you already wrote.'
      when 16 then 'The obstacle-avoiding robot finally joins everything: it senses an obstacle, thinks about what to do, and acts — stepping into full autonomy.'
      when 17 then 'Autonomous navigation turns a reactive robot into an intended-travel robot: it plans, follows, and corrects its route using sensor feedback.'
      when 18 then 'The mopping robot adds a physical payload to a reliable mover: a damp cloth or sponge underneath, a simple brush motor or wiper, and a pattern of movement that actually covers the floor.'
      when 19 then 'A soccer robot competes: find the ball, chase it, and push it toward the goal — all through sensors, decisions, and quick movement with no remote control.'
      when 20 then 'The Robotics Challenge assembles every skill into one timed obstacle course under exam-like conditions — the rehearsal for capstone week.'
      when 21 then 'The ESP32 brings WiFi and Bluetooth to the same GPIO world you already know, turning a sensing project into a truly connected smart system.'
      when 22 then 'The smart security system combines a motion sensor, a light/door sensor, an alert output, and the ESP32-connected reporting of Week 21 into one coordinated household.'
      when 23 then 'The capstone is the engineer''s exam: your team picks a real problem and designs an original system — problem, plan, components, build, test, and demonstration.'
      when 24 then 'The final week: build to the plan, test every requirement, debug failures with the layered method, and demo a finished system with pride.'
    end,
  'paragraphs',
    jsonb_build_array(
      'This week focuses on ' || week.title || ': ' || coalesce(week.description, ''),
      'The lesson objectives are: ' ||
        coalesce(array_to_string(lesson.objectives, '; '), lesson.title) || '.',
      'Use the worked C++ example to predict the result, run it, and change one input or condition. For hardware tasks, check wiring and component safety before powering the board.'
    ),
  'examples',
    jsonb_build_array(
      case week.week_number
        when 1 then E'#include <iostream>\nint main() {\n  std::cout << "Input -> process -> output\\n";\n  return 0;\n}'
        when 2 then E'int sensorValue = 512;\nfloat voltage = sensorValue * 5.0f / 1023.0f;\nbool isHigh = sensorValue > 500;'
        when 3 then E'int lightLevel = 45;\nif (lightLevel < 50) {\n  std::cout << "Turn the light on";\n} else {\n  std::cout << "Keep the light off";\n}'
        when 4 then E'for (int count = 0; count < 5; count++) {\n  std::cout << count << "\\n";\n}'
        when 5 then E'int doubleValue(int value) {\n  return value * 2;\n}'
        when 6 then E'int readings[] = {420, 510, 480};\nint total = 0;\nfor (int value : readings) total += value;'
        when 7 then E'void setup() { Serial.begin(9600); }\nvoid loop() {\n  Serial.println("Arduino is running");\n  delay(1000);\n}'
        when 8 then E'const int ledPin = 13;\nvoid setup() { pinMode(ledPin, OUTPUT); }\nvoid loop() { digitalWrite(ledPin, HIGH); }'
        when 9 then E'const int buttonPin = 2;\nvoid setup() { pinMode(buttonPin, INPUT_PULLUP); }\nvoid loop() { bool pressed = digitalRead(buttonPin) == LOW; }'
        when 10 then E'int sensorValue = analogRead(A0);\nSerial.println(sensorValue);'
        when 11 then E'const int buzzerPin = 8;\nvoid setup() { tone(buzzerPin, 440, 500); }\nvoid loop() {}'
        when 12 then E'#include <LiquidCrystal.h>\nLiquidCrystal lcd(12, 11, 5, 4, 3, 2);\nvoid setup() { lcd.begin(16, 2); lcd.print("Sensor ready"); }\nvoid loop() {}'
        when 13 then E'int sensorValue = analogRead(A0);\nfloat voltage = sensorValue * 5.0f / 1023.0f;\nSerial.println(voltage);'
        when 14 then E'long duration = pulseIn(echoPin, HIGH, 30000UL);\nfloat distanceCm = duration * 0.0343f / 2.0f;'
        when 15 then E'#include <Servo.h>\nServo gate;\nvoid setup() { gate.attach(9); gate.write(90); }\nvoid loop() {}'
        when 16 then E'const int relayPin = 7;\nvoid setup() { pinMode(relayPin, OUTPUT); }\nvoid loop() { digitalWrite(relayPin, LOW); }'
        when 17 then E'if (Serial.available() > 0) {\n  char command = Serial.read();\n  Serial.println(command);\n}'
        when 18 then E'#include "BluetoothSerial.h"\nBluetoothSerial SerialBT;\nvoid setup() { SerialBT.begin("ClassroomBot"); }\nvoid loop() { SerialBT.println("sensor ready"); delay(1000); }'
        when 19 then E'const int ledPin = 2;\nvoid setup() { pinMode(ledPin, OUTPUT); }\nvoid loop() { digitalWrite(ledPin, HIGH); }'
        when 20 then E'#include <WiFi.h>\nconst char* ssid = "YOUR_WIFI_NAME";\nconst char* password = "YOUR_WIFI_PASSWORD";\nvoid setup() { Serial.begin(115200); WiFi.begin(ssid, password); }\nvoid loop() { if (WiFi.status() == WL_CONNECTED) Serial.println("Connected"); delay(1000); }'
        when 21 then E'void setMotorDirection(bool forward) {\n  digitalWrite(in1, forward ? HIGH : LOW);\n  digitalWrite(in2, forward ? LOW : HIGH);\n}'
        when 22 then E'if (distanceCm < 20) {\n  stopMotors();\n  turnRight();\n} else {\n  moveForward();\n}'
        when 23 then E'void loop() {\n  int reading = analogRead(sensorPin);\n  updateDecision(reading);\n  updateOutput();\n}'
        when 24 then E'void setup() { configureInputs(); configureOutputs(); }\nvoid loop() {\n  readSensors();\n  applyDecision();\n  updateActuators();\n}'
      end
    ),
  'activities',
    jsonb_build_array(
      'Read the lesson objective and explain the main idea in your own words.',
      'Run or trace the example for ' || lesson.title || ' and describe each step.',
      'Change one value or condition, test the result, and record what changed.'
    ),
  'skills', to_jsonb(coalesce(lesson.objectives, array[]::text[])),
  'project', week.description,
  'hints',
    jsonb_build_array(
      'Predict the output before you run the example.',
      'Change one thing at a time and test the normal and boundary cases.'
    ),
  'challenge',
    'Extend the example to demonstrate this objective: ' ||
      coalesce(lesson.objectives[1], lesson.title) || '.',
  'reflection',
    'How does the example demonstrate ' ||
      coalesce(lesson.objectives[1], lesson.title) || '?'
)
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
where lesson.week_id = week.id
  and course.slug = 'cpp-embedded-robotics'
  and lesson.lesson_number = 1;

do $$
begin
  if (
    select count(*)
    from public.academy_lessons lesson
    join public.academy_weeks week on week.id = lesson.week_id
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'python-for-ai-machine-learning'
      and week.week_number between 1 and 11
      and lesson.lesson_number = 1
      and lesson.title not like 'Capstone%'
      and lesson.content ->> 'explanation' not like '%final week%'
  ) <> 11 then
    raise exception 'Python lessons 1-11 were not fully restored.';
  end if;

  if (
    select count(distinct (lesson.id, exercise.title))
    from public.academy_exercises exercise
    join public.academy_lessons lesson on lesson.id = exercise.lesson_id
    join public.academy_weeks week on week.id = lesson.week_id
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'python-for-ai-machine-learning'
      and week.week_number between 1 and 11
      and lesson.lesson_number = 1
      and exercise.title like 'Lesson objective check %'
  ) <> 33 then
    raise exception 'Python lesson-one objective checks were not fully restored.';
  end if;

  if exists (
    select 1
    from public.academy_exercises exercise
    join public.academy_lessons lesson on lesson.id = exercise.lesson_id
    join public.academy_weeks week on week.id = lesson.week_id
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'python-for-ai-machine-learning'
      and week.week_number between 1 and 11
      and lesson.lesson_number = 1
      and exercise.title like 'Lesson objective check %'
      and exercise.instructions like '%Capstone brief%'
  ) then
    raise exception 'Python capstone quiz wording remains in lesson-one checks.';
  end if;

  if exists (
    select 1
    from public.academy_exercises exercise
    join public.academy_lessons lesson on lesson.id = exercise.lesson_id
    join public.academy_weeks week on week.id = lesson.week_id
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'python-for-ai-machine-learning'
      and week.week_number between 1 and 11
      and lesson.lesson_number = 1
      and (
        exercise.title like 'Lesson objective check 1:%'
        or exercise.title like 'Lesson objective check 2:%'
      )
      and exercise.question_type = 'multiple_choice'
      and (
        jsonb_array_length(exercise.choices) <> 4
        or not exercise.choices @> jsonb_build_array(exercise.correct_answer)
      )
  ) then
    raise exception 'Python objective questions must have four choices including the correct answer.';
  end if;

  if (
    select count(*)
    from public.academy_lessons lesson
    join public.academy_weeks week on week.id = lesson.week_id
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'cpp-embedded-robotics'
      and week.week_number between 1 and 24
      and lesson.lesson_number = 1
      and lesson.content ->> 'explanation' not like '%small investigation from question to recommendation%'
      and jsonb_array_length(lesson.content -> 'examples') > 0
      and jsonb_array_length(lesson.content -> 'activities') > 0
  ) <> 24 then
    raise exception 'C++ lesson-one content was not fully restored.';
  end if;
end;
$$;

notify pgrst, 'reload schema';
