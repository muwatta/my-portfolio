-- Restore the week-specific Python modules that were overwritten with the
-- capstone sequence. Update existing rows in place so lesson IDs, progress,
-- exercises, assignments, and submissions remain attached.
with weekly_topics (
  week_number,
  topic,
  focus,
  starter_code,
  bug_code,
  next_step
) as (
  values
    (1, 'Variables and Output', 'store values and display useful output',
      E'name = ''Ada''\nage = 13\nprint(f''Hello, {name}!'')\nprint(f''Next year: {age + 1}'')',
      E'print(greeting)\n# Bug: greeting has not been assigned a value.',
      'Add a favourite subject variable and include it in a clear introduction.'),
    (2, 'Decisions and Conditions', 'compare values and choose a branch',
      E'score = 72\nif score >= 50:\n    print(''Pass'')\nelse:\n    print(''Try again'')',
      E'score = 72\nif score = 50:\n    print(''Pass'')\n# Bug: a condition needs a comparison operator.',
      'Add an elif branch for a score of 80 or more.'),
    (3, 'Loops and Lists', 'repeat an action for each list item',
      E'scores = [60, 75, 82]\ntotal = 0\nfor score in scores:\n    total += score\nprint(''Total:'', total)',
      E'scores = [60, 75, 82]\nfor score in scores:\nprint(score)\n# Bug: the loop body must be indented.',
      'Count how many scores are at least 70, then print the count.'),
    (4, 'Functions and Dictionaries', 'organize labeled values and reuse a function',
      E'def describe(person):\n    return f"{person[''name'']} is learning {person[''subject'']}"\n\nstudent = {''name'': ''Ada'', ''subject'': ''Python''}\nprint(describe(student))',
      E'def greet(name):\n    return ''Hello, '' + name\n\nprint(greet())\n# Bug: greet requires one name argument.',
      'Add a second dictionary field and use a function to format it.'),
    (5, 'Files and Errors', 'read a text file and handle a missing-file error',
      E'try:\n    with open(''notes.txt'', encoding=''utf-8'') as file:\n        print(file.read())\nexcept FileNotFoundError:\n    print(''Create notes.txt before reading it.'')',
      E'try:\n    with open(''notes.txt'', encoding=''utf-8'') as file:\n        print(file.read())\nexcept ValueError:\n    print(''The file was not found.'')\n# Bug: a missing file raises FileNotFoundError.',
      'Write a short note to a file, then read it back using a with block.'),
    (6, 'Pandas Tables', 'inspect rows and columns in a small synthetic dataset',
      E'import pandas as pd\n\ndata = pd.DataFrame({''score'': [7, 8, 10], ''practice_hours'': [1, 2, 4]})\nprint(data.head())\nprint(data.shape)',
      E'import pandas as pd\n\ndata = pd.DataFrame({''score'': [7, 8, 10]})\nprint(data[''scores''].mean())\n# Bug: the column is named score, not scores.',
      'Print the column names and the average score; explain what each row represents.'),
    (7, 'Charts and Patterns', 'create a labeled chart and describe its pattern',
      E'import matplotlib.pyplot as plt\n\nweeks = [1, 2, 3]\nscores = [6, 8, 10]\nplt.plot(weeks, scores, marker=''o'')\nplt.xlabel(''Week'')\nplt.ylabel(''Score'')\nplt.title(''Practice scores (fictional data)'')\nplt.show()',
      E'import matplotlib.pyplot as plt\n\nweeks = [1, 2, 3]\nscores = [6, 8]\nplt.plot(weeks, scores)\n# Bug: x and y must contain the same number of values.',
      'Change one fictional score, rerun the chart, and describe what changed without claiming cause.'),
    (8, 'Features and Targets', 'separate model inputs from the value to predict',
      E'features = [[1], [2], [3]]\ntarget = [4, 6, 8]\nprint(''Features:'', features)\nprint(''Target:'', target)',
      E'features = [[1], [2], [3]]\ntarget = [4, 6]\nprint(len(features), len(target))\n# Bug: every input row needs a matching target.',
      'Add a second feature column and explain which value remains the target.'),
    (9, 'Training a First Model', 'fit a simple model and make a prediction',
      E'from sklearn.linear_model import LinearRegression\n\nfeatures = [[1], [2], [3]]\ntarget = [2, 4, 6]\nmodel = LinearRegression()\nmodel.fit(features, target)\nprint(model.predict([[4]]))',
      E'from sklearn.linear_model import LinearRegression\n\nmodel = LinearRegression()\nmodel.fit([[1], [2], [3]], [2, 4])\n# Bug: there are three feature rows but only two target values.',
      'Change one training pair and compare the prediction for a new input.'),
    (10, 'Experiments and Evaluation', 'change one choice and record the result',
      E'experiment = ''Baseline: predict the training-set mean.''\nresult = ''Record the test error here.''\nprint(experiment)\nprint(result)',
      E'from sklearn.linear_model import LinearRegression\n\nX_train = [[1], [2], [3]]\nX_test = [[4]]\nmodel = LinearRegression()\nmodel.fit(X_test, [8])\n# Bug: fitting on the test data makes evaluation unreliable.',
      'Write down a baseline, change one setting, and compare both results on held-out data.'),
    (11, 'Independent Project Planning', 'frame a small question and plan evidence',
      E'question = ''Can practice time help estimate a fictional quiz score?''\nfeatures = [''practice_hours'']\ntarget = ''quiz_score''\nprint(question)\nprint(''Features:'', features)\nprint(''Target:'', target)',
      E'question = ''What will I investigate?''\nprint(findings)\n# Bug: findings has not been defined.',
      'Choose a synthetic dataset, identify its feature and target, and state one limitation.')
),
module_roles (
  lesson_number,
  kind,
  objective,
  activity
) as (
  values
    (2, 'Session 2', 'Explain the main idea and identify the key values or steps.',
      'Read the example and describe what each important line does.'),
    (3, 'Practice', 'Apply the concept to a small, changed example.',
      'Change one input or value, run the program, and record the output.'),
    (4, 'Guided Practice', 'Complete a short task using the week''s concept.',
      'Extend the starter program one step at a time and test each change.'),
    (5, 'Week Challenge', 'Solve a small problem with less guidance.',
      'Build a solution for a new set of values and explain your choices.'),
    (6, 'Lab', 'Build and test a practical example.',
      'Run the starter, add the next step, and check the result against your prediction.'),
    (7, 'Bug Hunt', 'Find and fix a mistake in topic-related code.',
      'Inspect the buggy example, identify the cause, fix it, and explain why it failed.'),
    (8, 'Mission', 'Combine the concept with a clear, practical outcome.',
      'Create a small finished example and show another learner how it works.')
)
update public.academy_lessons lesson
set
  title = roles.kind || ': ' || topics.topic,
  slug = 'week-' || topics.week_number || '-restored-module-' || lesson.lesson_number,
  objectives = array[
    roles.objective,
    'Use ' || lower(topics.topic) || ' in a short Python example.',
    'Test the result and explain one limitation or learning point.'
  ]::text[],
  content = jsonb_build_object(
    'goal', roles.objective || ' Focus: ' || lower(topics.focus) || '.',
    'explanation', 'This week builds ' || lower(topics.topic) ||
      ' before moving on to the next part of the Python and machine-learning course.',
    'paragraphs', jsonb_build_array(
      'Focus: ' || topics.focus || '. Work with the example before changing it.',
      'Run the code, observe its output, and explain what the values or steps represent.'
    ),
    'examples', jsonb_build_array(topics.starter_code),
    'starter_code', case
      when lesson.lesson_number = 7 then topics.bug_code
      else topics.starter_code
    end,
    'activities', jsonb_build_array(
      roles.activity,
      topics.next_step,
      'Write one sentence describing what you tested and what happened.'
    ),
    'hints', jsonb_build_array(
      'Read the example before editing it.',
      'Change one thing at a time and run the code again.',
      'Use the error message and printed output as evidence.'
    ),
    'challenge', topics.next_step,
    'reflection', 'Which change did you test, and what did the result teach you?',
    'skills', jsonb_build_array(topics.topic, 'testing', 'debugging')
  )
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
join weekly_topics topics on topics.week_number = week.week_number
cross join module_roles roles
where lesson.week_id = week.id
  and lesson.lesson_number = roles.lesson_number
  and lesson.lesson_number between 2 and 8
  and week.week_number between 1 and 11
  and course.slug = 'python-for-ai-machine-learning';

notify pgrst, 'reload schema';
