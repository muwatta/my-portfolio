-- Extend Python for AI and ML to twelve weeks with a complete, practical
-- capstone. The project uses synthetic classroom-energy data, not student data.

update public.academy_courses
set duration_weeks = 12,
    description = 'A 12-week practical Python and machine-learning course for secondary school students. Build programming foundations, explore and visualize data, train and evaluate a model, then communicate a responsible end-to-end capstone.',
    updated_at = now()
where slug = 'python-for-ai-machine-learning';

insert into public.academy_weeks (
  course_id, week_number, title, description, published, sort_order
)
select
  course.id,
  week.week_number,
  week.title,
  week.description,
  true,
  week.week_number
from public.academy_courses course
cross join (
  values
    (1, 'Python foundations', 'Use variables, values, input, and output to describe a problem clearly.'),
    (2, 'Programming thinking', 'Use conditions and step-by-step logic to make a program respond to different cases.'),
    (3, 'Data handling', 'Use loops and collections to organize, inspect, and summarize information.'),
    (4, 'Functions and reusable code', 'Break a larger task into small, named functions that are easier to test and improve.'),
    (5, 'NumPy and arrays', 'Represent numeric data with arrays and calculate useful summaries.'),
    (6, 'Pandas and datasets', 'Load, inspect, clean, and summarize rows and columns with Pandas.'),
    (7, 'Visualizing data', 'Choose a useful chart and explain the pattern it reveals.'),
    (8, 'AI concepts and responsibility', 'Distinguish features from targets and consider privacy, fairness, and data limitations.'),
    (9, 'Machine learning basics', 'Prepare data, split it into training and test sets, and fit a first model.'),
    (10, 'Model evaluation', 'Measure model performance honestly, compare approaches, and look for overfitting or leakage.'),
    (11, 'Independent investigation', 'Plan a small data question, build a reproducible analysis, and communicate findings.'),
    (12, 'Capstone: Data to Decision', 'Bring together Python, NumPy, Pandas, visualization, machine learning, evaluation, and responsible communication in one complete project.')
) as week(week_number, title, description)
where course.slug = 'python-for-ai-machine-learning'
on conflict (course_id, week_number) do update
set title = case
      when excluded.week_number = 12 then excluded.title
  else academy_weeks.title
    end,
    description = excluded.description,
    published = true,
    sort_order = excluded.sort_order;

insert into public.academy_lessons (
  week_id, title, slug, lesson_number, objectives, content, published, sort_order
)
select
  week.id,
  lesson.title,
  lesson.slug,
  lesson.lesson_number,
  lesson.objectives,
  lesson.content,
  true,
  lesson.lesson_number
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
cross join (
  values
    (
      1,
      'Capstone brief: ask a useful question',
      'capstone-ask-a-useful-question',
      array['Define a focused question and a measurable goal', 'Plan a project that can be checked with evidence', 'Explain why the data is synthetic'],
      jsonb_build_object(
        'explanation', 'For the final week, build a small investigation from question to recommendation. You will use a supplied synthetic dataset about classroom conditions and energy use. The numbers are invented for learning: they are not measurements from a real school, room, or student.',
        'paragraphs', jsonb_build_array(
          'Project question: can temperature, room occupancy, and whether lights are on help us estimate the energy-use value in this small example dataset?',
          'A useful investigation is narrow enough to finish, has a target you can measure, and keeps a record of what the evidence can and cannot show. Do not collect names, student records, or other personal data.',
          'Before coding, write a one-sentence question, name the target (energy_kwh), list the possible features, and choose a check for success such as mean absolute error on rows kept out of training.'
        ),
        'activities', jsonb_build_array(
          'Write the project question and the intended audience in plain language.',
          'Make a short plan with data, cleaning, analysis, model, evaluation, and communication steps.',
          'State one reason this tiny synthetic dataset cannot support real operational decisions.'
        ),
        'skills', jsonb_build_array('problem framing', 'variables', 'planning', 'responsible data use'),
        'project', 'Create a reproducible mini-investigation that ends with a measured result and a cautious recommendation, not just a model prediction.',
        'hints', jsonb_build_array(
          'A good question names both the information you will use and what you want to estimate.',
          'Keep the target separate from the feature columns.',
          'The dataset is deliberately small; say so when you explain the result.'
        ),
        'challenge', 'Suggest one additional non-personal measurement that could make a future energy study more useful, and explain how you would collect it safely.',
        'reflection', 'What decision could your analysis inform in principle, and what evidence would you still need before acting on it?',
        'weekly_plan', jsonb_build_array(
          jsonb_build_object('label', 'Frame', 'activity', 'Write the question, target, success check, and data-responsibility note.'),
          jsonb_build_object('label', 'Prepare', 'activity', 'Inspect the synthetic rows, check missing or unusual values, and document cleaning choices.'),
          jsonb_build_object('label', 'Explore', 'activity', 'Use NumPy and Pandas summaries, then make and explain one useful visualization.'),
          jsonb_build_object('label', 'Model', 'activity', 'Split before fitting, train a baseline model on training rows, and predict held-out rows.'),
          jsonb_build_object('label', 'Evaluate', 'activity', 'Calculate an error metric, inspect mistakes, and identify limits or possible leakage.'),
          jsonb_build_object('label', 'Communicate', 'activity', 'Submit readable code and a short report with evidence, limitations, and a next step.')
        ),
        'weekly_minutes', 320
      )
    ),
    (
      2,
      'Capstone data: build a trustworthy table',
      'capstone-build-a-trustworthy-table',
      array['Identify rows, features, and target', 'Create a Pandas DataFrame from supplied data', 'Check for missing, duplicate, and implausible values'],
      jsonb_build_object(
        'explanation', 'A model is only as useful as the table and question behind it. In this project, every row is one invented room snapshot. Feature columns describe conditions; energy_kwh is the value to estimate.',
        'paragraphs', jsonb_build_array(
          'The supplied values are synthetic. They are small enough to inspect by eye and include one missing occupancy value so you can practise checking rather than trusting data blindly.',
          'Pandas DataFrames label rows and columns. Use head(), info(), isna().sum(), duplicated(), and describe() to learn what is in the table before choosing a model.',
          'Cleaning is a documented decision, not a trick for improving a score. For this practice dataset, fill a missing numeric occupancy value with the median and explain that choice.'
        ),
        'examples', jsonb_build_array(
          E'data = pd.DataFrame(rows)\nprint(data.head())\nprint(data.isna().sum())',
          E'data["occupants"] = data["occupants"].fillna(data["occupants"].median())\nprint(data.describe())'
        ),
        'activities', jsonb_build_array(
          'Create the DataFrame and print its column names, shape, and first five rows.',
          'Count missing values and duplicates before changing the data.',
          'Fill the missing occupants value with the median and state why that is a reasonable classroom exercise.'
        ),
        'connection', 'Real machine-learning work begins with understanding data, not selecting an algorithm.',
        'skills', jsonb_build_array('Pandas', 'DataFrames', 'missing values', 'data quality'),
        'hints', jsonb_build_array(
          'Use one list of dictionaries, with the same column names in every row.',
          'Call isna().sum() before fillna() so you can report what changed.',
          'Keep energy_kwh as the target column; do not silently discard it.'
        ),
        'challenge', 'Add a check that refuses to continue if any feature or target value is still missing.',
        'reflection', 'Which data-quality check would you keep if the dataset grew to thousands of rows, and why?',
        'weekly_plan', jsonb_build_array(
          jsonb_build_object('label', 'Frame', 'activity', 'Write the question, target, success check, and data-responsibility note.'),
          jsonb_build_object('label', 'Prepare', 'activity', 'Inspect the synthetic rows, check missing or unusual values, and document cleaning choices.'),
          jsonb_build_object('label', 'Explore', 'activity', 'Use NumPy and Pandas summaries, then make and explain one useful visualization.'),
          jsonb_build_object('label', 'Model', 'activity', 'Split before fitting, train a baseline model on training rows, and predict held-out rows.'),
          jsonb_build_object('label', 'Evaluate', 'activity', 'Calculate an error metric, inspect mistakes, and identify limits or possible leakage.'),
          jsonb_build_object('label', 'Communicate', 'activity', 'Submit readable code and a short report with evidence, limitations, and a next step.')
        ),
        'weekly_minutes', 320
      )
    ),
    (
      3,
      'Capstone analysis: clean and summarize',
      'capstone-clean-and-summarize',
      array['Apply a repeatable cleaning function', 'Use NumPy to summarize numeric values', 'Check data before plotting or modelling'],
      jsonb_build_object(
        'explanation', 'Turn the inspection into a repeatable preparation step. Functions make the cleaning choices visible and reusable, while NumPy helps summarize numeric columns.',
        'paragraphs', jsonb_build_array(
          'Write a function that receives a DataFrame and returns a cleaned copy. This makes it easier to test the original and cleaned data separately.',
          'Check that the target and feature columns are present, fill the one missing occupancy value, and confirm that the cleaned table has no missing values in the columns you need.',
          'Use NumPy for a range or mean when it helps answer the question. A summary is evidence to inspect, not proof that one feature causes energy use.'
        ),
        'examples', jsonb_build_array(
          E'def clean_data(frame):\n    clean = frame.copy()\n    clean["occupants"] = clean["occupants"].fillna(clean["occupants"].median())\n    return clean',
          E'energy = data["energy_kwh"].to_numpy()\nprint("energy range:", np.ptp(energy))'
        ),
        'activities', jsonb_build_array(
          'Write clean_data(frame) and return a new DataFrame instead of changing the original.',
          'Print the cleaned row count and the number of missing values in each project column.',
          'Use NumPy to calculate the energy range and compare it with Pandas describe().'
        ),
        'skills', jsonb_build_array('functions', 'NumPy', 'Pandas', 'validation'),
        'project', 'Build a small, testable data-preparation function that you can reuse in the final script.',
        'hints', jsonb_build_array(
          'Use frame.copy() so your cleaning function does not surprise its caller.',
          'Check that "occupants" exists before trying to fill it.',
          'Print a before-and-after missing-value count.'
        ),
        'challenge', 'Add a clear ValueError if the required target column is absent.',
        'reflection', 'How does a named cleaning function make your analysis easier for another person to review?',
        'weekly_plan', jsonb_build_array(
          jsonb_build_object('label', 'Frame', 'activity', 'Write the question, target, success check, and data-responsibility note.'),
          jsonb_build_object('label', 'Prepare', 'activity', 'Inspect the synthetic rows, check missing or unusual values, and document cleaning choices.'),
          jsonb_build_object('label', 'Explore', 'activity', 'Use NumPy and Pandas summaries, then make and explain one useful visualization.'),
          jsonb_build_object('label', 'Model', 'activity', 'Split before fitting, train a baseline model on training rows, and predict held-out rows.'),
          jsonb_build_object('label', 'Evaluate', 'activity', 'Calculate an error metric, inspect mistakes, and identify limits or possible leakage.'),
          jsonb_build_object('label', 'Communicate', 'activity', 'Submit readable code and a short report with evidence, limitations, and a next step.')
        ),
        'weekly_minutes', 320
      )
    ),
    (
      4,
      'Capstone patterns: analyze and visualize',
      'capstone-analyze-and-visualize',
      array['Compare features with the target using summaries', 'Create a chart that answers a question', 'Describe a pattern without claiming causation'],
      jsonb_build_object(
        'explanation', 'Exploratory analysis helps you decide what to investigate. Use a chart with labels and a clear question, then describe only the pattern visible in this small synthetic sample.',
        'paragraphs', jsonb_build_array(
          'A scatter plot can show how two numeric columns vary together. A grouped summary can compare typical energy values when lights are on and off.',
          'Use Pandas groupby() or NumPy calculations to produce a simple summary. Matplotlib can create a labeled scatter plot. The in-browser practice terminal displays printed text rather than chart images, so use the grouped numeric summary there or run the chart in an environment that renders figures.',
          'A visible association is not proof of cause. Room size, equipment, weather, measurement error, and many other factors are absent from this toy dataset.'
        ),
        'examples', jsonb_build_array(
          E'print(data.groupby("lights_on")["energy_kwh"].mean())',
          E'plt.scatter(data["temperature_c"], data["energy_kwh"])\nplt.xlabel("Temperature (C)")\nplt.ylabel("Synthetic energy use (kWh)")\nplt.title("Practice data only")\nplt.show()'
        ),
        'activities', jsonb_build_array(
          'Compare mean energy_kwh for lights_on values 0 and 1.',
          'Create a labeled scatter plot of temperature_c and energy_kwh, and print the grouped comparison so the result is visible in the text-only practice terminal.',
          'Write two sentences: one describing the observed pattern and one warning about what it does not prove.'
        ),
        'connection', 'Visualizations help people inspect patterns, but careful language keeps an observation from turning into an unsupported claim.',
        'skills', jsonb_build_array('Pandas groupby', 'Matplotlib', 'NumPy', 'data communication'),
        'hints', jsonb_build_array(
          'Check the result of groupby before deciding whether a chart is useful.',
          'Label both axes and include units where known.',
          'Call the readings synthetic whenever you describe the chart.'
        ),
        'challenge', 'Make a second chart comparing occupancy with energy use and explain which view is easier to interpret.',
        'reflection', 'Which chart feature helped a reader understand your question most quickly?',
        'weekly_plan', jsonb_build_array(
          jsonb_build_object('label', 'Frame', 'activity', 'Write the question, target, success check, and data-responsibility note.'),
          jsonb_build_object('label', 'Prepare', 'activity', 'Inspect the synthetic rows, check missing or unusual values, and document cleaning choices.'),
          jsonb_build_object('label', 'Explore', 'activity', 'Use NumPy and Pandas summaries, then make and explain one useful visualization.'),
          jsonb_build_object('label', 'Model', 'activity', 'Split before fitting, train a baseline model on training rows, and predict held-out rows.'),
          jsonb_build_object('label', 'Evaluate', 'activity', 'Calculate an error metric, inspect mistakes, and identify limits or possible leakage.'),
          jsonb_build_object('label', 'Communicate', 'activity', 'Submit readable code and a short report with evidence, limitations, and a next step.')
        ),
        'weekly_minutes', 320
      )
    ),
    (
      5,
      'Capstone model: train an honest baseline',
      'capstone-train-an-honest-baseline',
      array['Separate features from the target', 'Split data before fitting a model', 'Compare predictions with held-out answers'],
      jsonb_build_object(
        'explanation', 'Train a simple regression baseline and evaluate it on rows the model did not see while learning. This gives a more honest check than measuring performance on training data.',
        'paragraphs', jsonb_build_array(
          'Use temperature_c, occupants, and lights_on as features and energy_kwh as the target. The target must never be included among its own features.',
          'Split first, fit only on X_train and y_train, then predict X_test. Keep the split repeatable with random_state so classmates can compare results.',
          'Mean absolute error reports a typical absolute difference in the target units. A small number from a tiny synthetic dataset is not evidence that the model will work in a real classroom.'
        ),
        'examples', jsonb_build_array(
          E'X = data[["temperature_c", "occupants", "lights_on"]]\ny = data["energy_kwh"]\nX_train, X_test, y_train, y_test = train_test_split(\n    X, y, test_size=0.25, random_state=7\n)',
          E'model = LinearRegression().fit(X_train, y_train)\npredictions = model.predict(X_test)\nprint("MAE:", mean_absolute_error(y_test, predictions))'
        ),
        'activities', jsonb_build_array(
          'Create X and y with the intended features and target.',
          'Split before fitting and train LinearRegression only with the training data.',
          'Print the number of train and test rows, then calculate MAE from test predictions.'
        ),
        'skills', jsonb_build_array('features and target', 'train/test split', 'scikit-learn', 'regression'),
        'hints', jsonb_build_array(
          'Do not put energy_kwh inside X.',
          'Call fit with X_train and y_train, never the test data.',
          'Compare y_test with predictions, not y_train.'
        ),
        'challenge', 'Create a simple baseline that always predicts the training target mean and compare its held-out MAE with the regression model.',
        'reflection', 'Why is a test set more useful than checking only how closely the model fits its training rows?',
        'weekly_plan', jsonb_build_array(
          jsonb_build_object('label', 'Frame', 'activity', 'Write the question, target, success check, and data-responsibility note.'),
          jsonb_build_object('label', 'Prepare', 'activity', 'Inspect the synthetic rows, check missing or unusual values, and document cleaning choices.'),
          jsonb_build_object('label', 'Explore', 'activity', 'Use NumPy and Pandas summaries, then make and explain one useful visualization.'),
          jsonb_build_object('label', 'Model', 'activity', 'Split before fitting, train a baseline model on training rows, and predict held-out rows.'),
          jsonb_build_object('label', 'Evaluate', 'activity', 'Calculate an error metric, inspect mistakes, and identify limits or possible leakage.'),
          jsonb_build_object('label', 'Communicate', 'activity', 'Submit readable code and a short report with evidence, limitations, and a next step.')
        ),
        'weekly_minutes', 320
      )
    ),
    (
      6,
      'Capstone lab: build the full pipeline',
      'capstone-lab-full-pipeline',
      array['Combine data preparation, analysis, and modelling', 'Print repeatable evaluation results', 'Keep model evaluation separate from training'],
      jsonb_build_object(
        'explanation', 'This lab brings the course together in one runnable script. The rows are invented practice data. Run it, explain each stage, and change one safe assumption at a time.',
        'paragraphs', jsonb_build_array(
          'The script uses variables and lists to hold a small dataset, a function to clean missing values, Pandas to organize it, NumPy to summarize it, and scikit-learn to train and evaluate a model.',
          'The workflow is: question → inspect → clean → explore → split → fit on training rows → predict test rows → measure error → explain limits.',
          'On the first run, the browser may download data and machine-learning packages. Allow the package-loading step to finish before running again.'
        ),
        'examples', jsonb_build_array(
          E'X = clean[["temperature_c", "occupants", "lights_on"]]\ny = clean["energy_kwh"]\nX_train, X_test, y_train, y_test = train_test_split(\n    X, y, test_size=0.25, random_state=7\n)\nmodel = LinearRegression().fit(X_train, y_train)\nprint(mean_absolute_error(y_test, model.predict(X_test)))'
        ),
        'activities', jsonb_build_array(
          'Run the starter program and identify which lines prepare data, fit the model, and evaluate it.',
          'Add a printed data-quality check and a NumPy summary.',
          'Change random_state or test_size and record how the result changes; do not choose a split just because it gives a better score.'
        ),
        'connection', 'A complete machine-learning workflow is a sequence of small, inspectable steps, not a single magic command.',
        'skills', jsonb_build_array('variables', 'functions', 'NumPy', 'Pandas', 'scikit-learn', 'evaluation'),
        'starter_code', E'import numpy as np\nimport pandas as pd\nfrom sklearn.linear_model import LinearRegression\nfrom sklearn.metrics import mean_absolute_error\nfrom sklearn.model_selection import train_test_split\n\nrows = [\n    {"temperature_c": 20, "occupants": 5, "lights_on": 0, "energy_kwh": 8.3},\n    {"temperature_c": 22, "occupants": 8, "lights_on": 1, "energy_kwh": 12.1},\n    {"temperature_c": 25, "occupants": 10, "lights_on": 1, "energy_kwh": 13.7},\n    {"temperature_c": 18, "occupants": 3, "lights_on": 0, "energy_kwh": 7.4},\n    {"temperature_c": 30, "occupants": 12, "lights_on": 1, "energy_kwh": 16.2},\n    {"temperature_c": 27, "occupants": 9, "lights_on": 1, "energy_kwh": 14.4},\n    {"temperature_c": 23, "occupants": 6, "lights_on": 0, "energy_kwh": 10.5},\n    {"temperature_c": 19, "occupants": 4, "lights_on": 0, "energy_kwh": 8.2},\n    {"temperature_c": 28, "occupants": 11, "lights_on": 1, "energy_kwh": 15.3},\n    {"temperature_c": 21, "occupants": 5, "lights_on": 0, "energy_kwh": 9.2},\n    {"temperature_c": 24, "occupants": 8, "lights_on": 1, "energy_kwh": 12.5},\n    {"temperature_c": 26, "occupants": None, "lights_on": 1, "energy_kwh": 14.8},\n]\n\ndef prepare_data(source_rows):\n    data = pd.DataFrame(source_rows)\n    data["occupants"] = data["occupants"].fillna(data["occupants"].median())\n    return data\n\ndata = prepare_data(rows)\nX = data[["temperature_c", "occupants", "lights_on"]]\ny = data["energy_kwh"]\nX_train, X_test, y_train, y_test = train_test_split(\n    X, y, test_size=0.25, random_state=7\n)\nmodel = LinearRegression().fit(X_train, y_train)\npredictions = model.predict(X_test)\n\nprint("Rows:", len(data))\nprint("Energy range:", float(np.ptp(data["energy_kwh"].to_numpy())))\nprint("Test rows:", len(y_test))\nprint("Test MAE:", round(mean_absolute_error(y_test, predictions), 2), "kWh")\nprint("Reminder: synthetic practice data; not a real-world estimate.")',
        'project', 'Make the full pipeline easy for another learner to rerun and explain.',
        'hints', jsonb_build_array(
          'Keep the target out of the feature list.',
          'Use the same split for training and testing.',
          'The chart and metric describe this synthetic sample only.'
        ),
        'challenge', 'Add a baseline prediction using the training-set mean and print both baseline and model MAE.',
        'reflection', 'Which stage would you inspect first if the reported error suddenly became zero?',
        'weekly_plan', jsonb_build_array(
          jsonb_build_object('label', 'Frame', 'activity', 'Write the question, target, success check, and data-responsibility note.'),
          jsonb_build_object('label', 'Prepare', 'activity', 'Inspect the synthetic rows, check missing or unusual values, and document cleaning choices.'),
          jsonb_build_object('label', 'Explore', 'activity', 'Use NumPy and Pandas summaries, then make and explain one useful visualization.'),
          jsonb_build_object('label', 'Model', 'activity', 'Split before fitting, train a baseline model on training rows, and predict held-out rows.'),
          jsonb_build_object('label', 'Evaluate', 'activity', 'Calculate an error metric, inspect mistakes, and identify limits or possible leakage.'),
          jsonb_build_object('label', 'Communicate', 'activity', 'Submit readable code and a short report with evidence, limitations, and a next step.')
        ),
        'weekly_minutes', 320
      )
    ),
    (
      7,
      'Capstone bug hunt: catch leakage and bad evaluation',
      'capstone-bug-hunt-leakage',
      array['Recognize target leakage', 'Fit only on training data', 'Use held-out rows for evaluation'],
      jsonb_build_object(
        'explanation', 'A suspiciously perfect score may be a warning, not a victory. Find the problems in the starter code before trusting its evaluation.',
        'paragraphs', jsonb_build_array(
          'The starter program has three evaluation mistakes: the target is included in the features, the model is fitted on test rows, and performance is reported on those same rows.',
          'These choices let the model see information it should not have during a fair check. Remove the target from X, fit with X_train and y_train, then predict X_test.',
          'Also inspect the split and cleaning steps. A tidy score is not useful if the evaluation process leaks answers or the dataset is too small to represent the real world.'
        ),
        'activities', jsonb_build_array(
          'Run or inspect the code and point to the target leak.',
          'Repair the train/test flow so fitting uses training rows only.',
          'Calculate the metric using y_test and predictions made from X_test.'
        ),
        'skills', jsonb_build_array('debugging', 'data leakage', 'train/test split', 'honest evaluation'),
        'starter_code', E'import pandas as pd\nfrom sklearn.linear_model import LinearRegression\nfrom sklearn.metrics import mean_absolute_error\nfrom sklearn.model_selection import train_test_split\n\ndata = pd.DataFrame({\n    "temperature_c": [20, 22, 25, 18, 30, 27, 23, 19],\n    "occupants": [5, 8, 10, 3, 12, 9, 6, 4],\n    "lights_on": [0, 1, 1, 0, 1, 1, 0, 0],\n    "energy_kwh": [8.3, 12.1, 13.7, 7.4, 16.2, 14.4, 10.5, 8.2],\n})\nX = data[["temperature_c", "occupants", "lights_on", "energy_kwh"]]  # Bug: target leaks into features.\ny = data["energy_kwh"]\nX_train, X_test, y_train, y_test = train_test_split(\n    X, y, test_size=0.25, random_state=7\n)\nmodel = LinearRegression().fit(X_test, y_test)  # Bug: trains on the test set.\npredictions = model.predict(X_test)\nprint("Test MAE:", mean_absolute_error(y_test, predictions))  # The score is not an honest test.',
        'hints', jsonb_build_array(
          'Find a column that appears on both sides of the prediction.',
          'Training should use the training partition, not the test partition.',
          'The test partition should be used only after fitting, to estimate performance.'
        ),
        'challenge', 'Add a deliberate test that confirms none of the feature names equals the target name.',
        'reflection', 'Why can a leaked model look excellent while failing on new observations?',
        'weekly_plan', jsonb_build_array(
          jsonb_build_object('label', 'Frame', 'activity', 'Write the question, target, success check, and data-responsibility note.'),
          jsonb_build_object('label', 'Prepare', 'activity', 'Inspect the synthetic rows, check missing or unusual values, and document cleaning choices.'),
          jsonb_build_object('label', 'Explore', 'activity', 'Use NumPy and Pandas summaries, then make and explain one useful visualization.'),
          jsonb_build_object('label', 'Model', 'activity', 'Split before fitting, train a baseline model on training rows, and predict held-out rows.'),
          jsonb_build_object('label', 'Evaluate', 'activity', 'Calculate an error metric, inspect mistakes, and identify limits or possible leakage.'),
          jsonb_build_object('label', 'Communicate', 'activity', 'Submit readable code and a short report with evidence, limitations, and a next step.')
        ),
        'weekly_minutes', 320
      )
    ),
    (
      8,
      'Capstone mission: present a responsible data story',
      'capstone-present-a-responsible-data-story',
      array['Deliver an end-to-end data project', 'Support conclusions with results', 'Communicate limitations and a responsible next step'],
      jsonb_build_object(
        'explanation', 'Finish by presenting the question, data, method, result, and next step as one clear story. Your model is a learning tool, not an authority.',
        'paragraphs', jsonb_build_array(
          'Submit a readable Python script that prepares the synthetic dataset, reports a useful summary, and evaluates a model on held-out rows. Include at least one visualization or explain the numeric comparison you chose instead.',
          'Write a short report that names the question, target and features, cleaning decision, split, metric, one result, one limitation, and one next step.',
          'Be explicit that the dataset is synthetic and small. Do not claim that the model predicts a real school’s energy use or use it to make real decisions.'
        ),
        'activities', jsonb_build_array(
          'Run your final code from a clean start and check that another person can follow its output.',
          'Compare your model with a simple baseline and explain the result in plain language.',
          'Share one limitation and a safe, non-personal kind of additional data that could improve a future investigation.'
        ),
        'skills', jsonb_build_array('project synthesis', 'reproducible code', 'model evaluation', 'responsible AI', 'communication'),
        'starter_code', E'print("Week 12 capstone checklist")\nprint("1. State your question and target.")\nprint("2. Prepare and check the synthetic data.")\nprint("3. Explore a pattern with a summary or labeled chart.")\nprint("4. Split before fitting and keep the target out of the features.")\nprint("5. Compare a baseline with your model on held-out rows.")\nprint("6. Print a metric and write a short report with limitations.")\n\n# Start from the complete lab pipeline, then add your own comparison and report.',
        'project', 'Deliver an end-to-end investigation: question → data → cleaning → analysis → model → evaluation → responsible communication.',
        'hints', jsonb_build_array(
          'A metric needs context: name what it measures and the test rows it describes.',
          'A clear limitation improves a report; it does not weaken it.',
          'Keep the project reproducible with a fixed split seed and printed steps.'
        ),
        'challenge', 'Compare two simple feature sets while keeping the same held-out split. Explain which performed better and why that still does not establish real-world usefulness.',
        'reflection', 'Which skill from the first eleven weeks helped you most in this project, and what would you learn next?',
        'weekly_plan', jsonb_build_array(
          jsonb_build_object('label', 'Frame', 'activity', 'Write the question, target, success check, and data-responsibility note.'),
          jsonb_build_object('label', 'Prepare', 'activity', 'Inspect the synthetic rows, check missing or unusual values, and document cleaning choices.'),
          jsonb_build_object('label', 'Explore', 'activity', 'Use NumPy and Pandas summaries, then make and explain one useful visualization.'),
          jsonb_build_object('label', 'Model', 'activity', 'Split before fitting, train a baseline model on training rows, and predict held-out rows.'),
          jsonb_build_object('label', 'Evaluate', 'activity', 'Calculate an error metric, inspect mistakes, and identify limits or possible leakage.'),
          jsonb_build_object('label', 'Communicate', 'activity', 'Submit readable code and a short report with evidence, limitations, and a next step.')
        ),
        'weekly_minutes', 320
      )
    )
) as lesson(lesson_number, title, slug, objectives, content)
where course.slug = 'python-for-ai-machine-learning'
  and week.week_number = 12
on conflict (week_id, lesson_number) do update
set title = excluded.title,
    slug = excluded.slug,
    objectives = excluded.objectives,
    content = excluded.content,
    published = true,
    sort_order = excluded.sort_order;

-- Each capstone phase has three distinct, lesson-specific questions so practice
-- and lesson completion work for all eight published lessons.
insert into public.academy_exercises (
  lesson_id, title, instructions, starter_code, difficulty,
  expected_concepts, hints, explanation, question_type, choices,
  correct_answer, attempt_limit, published, status, sort_order
)
select
  lesson.id,
  question.title,
  question.instructions,
  '',
  question.difficulty,
  question.expected_concepts,
  question.hints,
  question.explanation,
  question.question_type,
  question.choices,
  question.correct_answer,
  3,
  true,
  'published',
  question.sort_order
from public.academy_lessons lesson
join public.academy_weeks week on week.id = lesson.week_id
join public.academy_courses course on course.id = week.course_id
join (
  values
    (1, 'Define the target', 'In the capstone question, which column is the value the model tries to estimate?', 'beginner', array['target', 'problem framing'], array['It is the answer the model predicts.', 'The other measured columns are possible features.'], 'energy_kwh is the target because it is the value the project aims to estimate.', 'multiple_choice', '["energy_kwh", "temperature_c", "occupants", "lights_on"]'::jsonb, 'energy_kwh', 1),
    (1, 'Synthetic data boundary', 'True or false: the capstone energy values are measurements from a real school.', 'beginner', array['synthetic data', 'responsibility'], array['The lesson says the values were invented.', 'Do not report them as real measurements.'], 'The supplied values are synthetic practice data and must not be described as real school measurements.', 'true_false', '["true", "false"]'::jsonb, 'false', 2),
    (1, 'Choose a success check', 'Which is a more honest way to check a regression model?', 'beginner', array['evaluation', 'held-out data'], array['Keep some rows out of training.', 'Measure prediction error on those rows.'], 'A held-out test set helps estimate performance on observations the model did not train on.', 'multiple_choice', '["Measure error on held-out rows", "Check only the training score", "Use the target as a feature", "Choose the best-looking chart"]'::jsonb, 'Measure error on held-out rows', 3),
    (2, 'Inspect missing values', 'Which Pandas expression counts missing values in each column?', 'beginner', array['Pandas', 'data quality'], array['First identify missing cells.', 'Then count them by column.'], 'isna().sum() counts the missing values in each DataFrame column.', 'multiple_choice', '["data.isna().sum()", "data.head().sum()", "data.columns.isna()", "data.fillna().sum()"]'::jsonb, 'data.isna().sum()', 1),
    (2, 'Rows and observations', 'True or false: in the capstone table, one row represents one synthetic room snapshot.', 'beginner', array['DataFrames', 'rows'], array['Each row is one observation.', 'Each column describes a field.'], 'Each row in the supplied practice table represents one invented room snapshot.', 'true_false', '["true", "false"]'::jsonb, 'true', 2),
    (2, 'Missing-value choice', 'What does the project lesson recommend for the one missing numeric occupants value?', 'beginner', array['cleaning', 'median'], array['Use a summary of the available values.', 'Explain your choice.'], 'For this practice dataset, fill the missing occupants value with the median and document the decision.', 'multiple_choice', '["Fill it with the median and document why", "Replace the whole target column", "Hide the missing-value count", "Copy the target value into it"]'::jsonb, 'Fill it with the median and document why', 3),
    (3, 'Preserve the original', 'Why does clean_data use frame.copy()?', 'developing', array['functions', 'data integrity'], array['A function should avoid surprising changes.', 'Keep the original available for comparison.'], 'Copying the frame lets the function return a cleaned result without unexpectedly changing the caller’s original data.', 'multiple_choice', '["To avoid changing the caller’s original DataFrame", "To duplicate every row twice", "To convert the target into a feature", "To remove the column names"]'::jsonb, 'To avoid changing the caller’s original DataFrame', 1),
    (3, 'NumPy range', 'What does numpy.ptp(values) calculate?', 'beginner', array['NumPy', 'range'], array['Compare the largest and smallest values.', 'It returns one spread value.'], 'ptp calculates the range: maximum minus minimum.', 'multiple_choice', '["Maximum minus minimum", "The number of columns", "The most frequent value", "The row labels"]'::jsonb, 'Maximum minus minimum', 2),
    (3, 'Validate before modelling', 'True or false: checking required columns before cleaning can reveal a malformed dataset early.', 'beginner', array['validation', 'data quality'], array['Confirm the target and features exist.', 'Fail early with a useful message.'], 'Checking required columns catches data problems before later analysis or model code fails.', 'true_false', '["true", "false"]'::jsonb, 'true', 3),
    (4, 'Describe a scatter plot', 'A scatter plot shows a pattern between temperature and energy. What can you safely conclude?', 'developing', array['visualization', 'correlation'], array['Describe only what this sample shows.', 'Association is not proof of cause.'], 'A plot can show an association in this small synthetic sample, but it does not prove that temperature causes energy use.', 'multiple_choice', '["It shows an observed pattern, not proof of cause", "Temperature definitely caused every value", "The data is real because it has a chart", "The model must be accurate"]'::jsonb, 'It shows an observed pattern, not proof of cause', 1),
    (4, 'Label axes', 'True or false: a chart should label its axes so readers know what each value represents.', 'beginner', array['Matplotlib', 'communication'], array['Include a variable name and unit where known.', 'A title alone may not explain both axes.'], 'Axis labels make a chart interpretable; include units when they are known.', 'true_false', '["true", "false"]'::jsonb, 'true', 2),
    (4, 'Group by a category', 'Which operation can compare average energy_kwh for lights_on groups?', 'beginner', array['Pandas groupby', 'summaries'], array['Group rows by the lights_on value.', 'Then calculate the mean target.'], 'groupby("lights_on")["energy_kwh"].mean() calculates a mean for each lights_on group.', 'multiple_choice', '["data.groupby(\"lights_on\")[\"energy_kwh\"].mean()", "data.head(\"lights_on\")", "data.columns.mean()", "data.fillna(\"lights_on\")"]'::jsonb, 'data.groupby("lights_on")["energy_kwh"].mean()', 3),
    (5, 'Keep target out of X', 'Which column must not be included among the features when energy_kwh is the target?', 'beginner', array['features', 'target leakage'], array['Do not provide the answer as an input.', 'Features should be known before prediction.'], 'Including energy_kwh in X leaks the answer into the model inputs.', 'multiple_choice', '["energy_kwh", "temperature_c", "occupants", "lights_on"]'::jsonb, 'energy_kwh', 1),
    (5, 'Fit on training data', 'True or false: the model should be fitted using X_train and y_train.', 'beginner', array['train/test split', 'model fitting'], array['The test data is held back.', 'Fit using training rows only.'], 'Fit the model on the training partition; keep the test rows for a later evaluation.', 'true_false', '["true", "false"]'::jsonb, 'true', 2),
    (5, 'Interpret MAE', 'What does mean absolute error summarize?', 'developing', array['regression', 'metrics'], array['Compare predictions with known test values.', 'It is an average absolute difference in target units.'], 'MAE is the average absolute difference between predictions and known values, in the target’s units.', 'multiple_choice', '["Average absolute prediction error in target units", "The number of training columns", "The percentage of missing features", "A proof that the model is fair"]'::jsonb, 'Average absolute prediction error in target units', 3),
    (6, 'Pipeline order', 'Which sequence avoids using test answers during model fitting?', 'developing', array['pipeline', 'evaluation'], array['Split before fit.', 'Evaluate only after fitting.'], 'Prepare and split first, fit on training data, then predict and evaluate on held-out test data.', 'multiple_choice', '["Split, fit on train, predict on test", "Fit on all rows, then split", "Predict the target, then create features", "Score training rows and call them test rows"]'::jsonb, 'Split, fit on train, predict on test', 1),
    (6, 'Repeatable split', 'Why set random_state in train_test_split during a class exercise?', 'beginner', array['reproducibility', 'train/test split'], array['The same seed can repeat a split.', 'It does not make a model universally accurate.'], 'A fixed random_state makes the split repeatable so results can be compared during the exercise.', 'multiple_choice', '["To make the split repeatable", "To guarantee real-world accuracy", "To remove missing values", "To turn test rows into training rows"]'::jsonb, 'To make the split repeatable', 2),
    (6, 'Read the metric', 'True or false: a small MAE on a tiny synthetic dataset proves the model will work in a real school.', 'beginner', array['limitations', 'evaluation'], array['The data is small and invented.', 'Explain what the metric does not prove.'], 'A metric on a tiny synthetic dataset does not establish real-world performance.', 'true_false', '["true", "false"]'::jsonb, 'false', 3),
    (7, 'Find target leakage', 'What is wrong when energy_kwh is included in X while y is also energy_kwh?', 'developing', array['debugging', 'leakage'], array['The answer is being supplied as an input.', 'Remove it from the features.'], 'The target is leaked into the features, allowing the model to see the answer it is meant to predict.', 'multiple_choice', '["The target leaks into the input features", "The dataset has too few column labels", "The split uses a fixed seed", "The code imports Pandas"]'::jsonb, 'The target leaks into the input features', 1),
    (7, 'Identify test-set training', 'True or false: calling fit(X_test, y_test) before reporting test MAE is a fair evaluation.', 'beginner', array['debugging', 'held-out data'], array['Test rows should be held back.', 'The model must not learn their answers.'], 'Fitting on the test rows makes the reported test score invalid.', 'true_false', '["true", "false"]'::jsonb, 'false', 2),
    (7, 'Repair model evaluation', 'After fitting on training rows, which data should be passed to predict for a test score?', 'beginner', array['prediction', 'test set'], array['Use the held-out feature rows.', 'Compare predictions with the held-out target.'], 'Predict from X_test and compare the result with y_test.', 'multiple_choice', '["X_test", "y_train", "X_train only", "The target column inside X"]'::jsonb, 'X_test', 3),
    (8, 'Capstone report', 'Which set of details makes a concise, responsible project report?', 'beginner', array['communication', 'responsibility'], array['Include method and evidence.', 'Mention limitations and a next step.'], 'A useful report names the question, data, method, result, limitation, and next step.', 'multiple_choice', '["Question, data, method, result, limitation, and next step", "Only the model score", "Only a chart title", "A prediction with no evidence"]'::jsonb, 'Question, data, method, result, limitation, and next step', 1),
    (8, 'Protect personal data', 'True or false: students should add real names or student records to the supplied project dataset.', 'beginner', array['privacy', 'responsible data use'], array['The project is designed around synthetic rows.', 'Do not add personal data.'], 'The capstone uses synthetic data; students should not add names or personal student records.', 'true_false', '["true", "false"]'::jsonb, 'false', 2),
    (8, 'Compare a baseline', 'Why compare the model with a simple baseline using the same held-out split?', 'developing', array['baseline', 'fair comparison'], array['Use the same test rows.', 'A more complex model should earn its complexity.'], 'A baseline gives context for whether the model adds value; using the same split makes the comparison fairer.', 'multiple_choice', '["To see whether the model improves on a simple reference fairly", "To make the test set part of training", "To hide the model error", "To guarantee the result applies everywhere"]'::jsonb, 'To see whether the model improves on a simple reference fairly', 3)
) as question(
  lesson_number, title, instructions, difficulty, expected_concepts, hints,
  explanation, question_type, choices, correct_answer, sort_order
)
  on question.lesson_number = lesson.lesson_number
where course.slug = 'python-for-ai-machine-learning'
  and week.week_number = 12
  and lesson.title like 'Capstone%'
  and not exists (
    select 1
    from public.academy_exercises existing
    where existing.lesson_id = lesson.id
      and existing.title = question.title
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
join public.academy_weeks week on week.id = lesson.week_id
join public.academy_courses course on course.id = week.course_id
where course.slug = 'python-for-ai-machine-learning'
  and week.week_number = 12
  and lesson.published
  and exercise.published
  and exercise.status = 'published'
  and exercise.question_type in ('multiple_choice', 'true_false', 'short_answer')
on conflict (lesson_id, kind, ref_id) do update
set title = excluded.title,
    points = excluded.points,
    status = excluded.status,
    sort_order = excluded.sort_order,
    required_for_completion = true;

insert into public.academy_assignments (
  course_id, week_id, lesson_id, created_by, title, instructions,
  starter_code, points, total_points, allowed_submission_types,
  retry_limit, rubric, published, is_draft, status, release_at
)
select
  course.id,
  week.id,
  lesson.id,
  coalesce(
    (
      select existing.created_by
      from public.academy_assignments existing
      where existing.course_id = course.id
        and existing.created_by is not null
      order by existing.created_at
      limit 1
    ),
    public.academy_primary_admin_id()
  ),
  'Week 12: responsible data-to-decision capstone',
  E'Submit one readable, runnable Python file and a short report as comments at the end of the file.\n\nYour project must:\n1. State a focused question about the supplied synthetic classroom-energy data.\n2. Create and inspect a Pandas DataFrame; report how you handle missing values.\n3. Use a function and at least one NumPy or Pandas summary.\n4. Create a labeled visualization or a clear numeric comparison.\n5. Keep energy_kwh out of the features, split before fitting, and train on training rows only.\n6. Compare a simple baseline with a model using the same held-out rows and report MAE.\n7. Explain one result, two limitations, and a safe next step.\n\nUse only the synthetic values in the capstone lessons. Do not include real student names, school records, or personal data. A chart is welcome, but your code and written explanation must also be understandable without seeing a chart.',
  E'print("Week 12 responsible data-to-decision capstone")\nprint("Start with the complete pipeline from the Week 12 lab.")\nprint("Add a baseline comparison and an evidence-based report.")\n# Include your short report as comments at the end of this file.',
  100,
  100,
  array['code']::text[],
  3,
  jsonb_build_object(
    'criteria', jsonb_build_array(
      jsonb_build_object('criterion', 'Data preparation and validation', 'max', 20),
      jsonb_build_object('criterion', 'Analysis and useful visualization or numeric comparison', 'max', 15),
      jsonb_build_object('criterion', 'Correct feature, target, split, and training workflow', 'max', 25),
      jsonb_build_object('criterion', 'Baseline comparison and model evaluation', 'max', 20),
      jsonb_build_object('criterion', 'Readable, reproducible code', 'max', 10),
      jsonb_build_object('criterion', 'Clear findings, limitations, and responsible next step', 'max', 10)
    )
  ),
  true,
  false,
  'published',
  now()
from public.academy_courses course
join public.academy_weeks week
  on week.course_id = course.id
 and week.week_number = 12
join public.academy_lessons lesson
  on lesson.week_id = week.id
 and lesson.lesson_number = 8
where course.slug = 'python-for-ai-machine-learning'
  and not exists (
    select 1
    from public.academy_assignments existing
    where existing.course_id = course.id
      and existing.title = 'Week 12: responsible data-to-decision capstone'
  );

do $$
begin
  if exists (
    select expected.week_number
    from generate_series(1, 12) as expected(week_number)
    left join public.academy_courses course
      on course.slug = 'python-for-ai-machine-learning'
    left join public.academy_weeks week
      on week.course_id = course.id
     and week.week_number = expected.week_number
    where week.id is null
       or not exists (
         select 1
         from public.academy_lessons lesson
         where lesson.week_id = week.id
           and lesson.published
           and lesson.content <> '{}'::jsonb
           and (
             lesson.content ? 'explanation'
             or lesson.content ? 'paragraphs'
             or lesson.content ? 'activities'
             or lesson.content ? 'starter_code'
           )
       )
  ) then
    raise warning 'Python for AI and ML must have published lesson content in all twelve weeks.';
  end if;

  if exists (
    select lesson.id
    from public.academy_lessons lesson
    join public.academy_weeks week on week.id = lesson.week_id
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'python-for-ai-machine-learning'
      and lesson.published
      and (
        select count(*)
        from public.academy_exercises exercise
        where exercise.lesson_id = lesson.id
          and exercise.published
          and exercise.status = 'published'
          and exercise.question_type in ('multiple_choice', 'true_false', 'short_answer')
      ) < 3
  ) then
    raise warning 'Every published Python lesson in the twelve-week course must have at least three scored practice questions.';
  end if;
end;
$$;

notify pgrst, 'reload schema';
