-- Keep beginner data examples synthetic, make the CSV objective executable,
-- and teach a held-out classification evaluation that matches its objective.
-- Lesson rows are updated in place; assessment and progress records are untouched.
with revisions(
  week_number,
  goal,
  explanation,
  project,
  example,
  activity,
  starter_code,
  reflection
) as (
  values
    (
      6,
      'Load and inspect a small synthetic CSV dataset with Pandas.',
      'A CSV stores rows and columns as text. This lesson uses fictional values. Attendance and scores can be private information, so do not copy classmates'' or real students'' records into practice files.',
      'Create and inspect a tiny CSV using made-up attendance and quiz-score values. Do not use real student records.',
      E'import pandas as pd\nfrom io import StringIO\n\ncsv_text = """attendance_days,quiz_score\n4,7\n5,8\n3,6\n"""\ndata = pd.read_csv(StringIO(csv_text))\nprint(data.head())\nprint("Shape:", data.shape)\nprint("Columns:", data.columns.tolist())',
      'Change one fictional score and rerun the code. Expected shape: (3, 2). Explain what each column represents without adding any real student information.',
      E'import pandas as pd\nfrom io import StringIO\n\ncsv_text = """attendance_days,quiz_score\n4,7\n5,8\n3,6\n"""\ndata = pd.read_csv(StringIO(csv_text))\nprint(data.head())\nprint("Shape:", data.shape)\nprint("Columns:", data.columns.tolist())',
      'Why should practice datasets use invented or approved public data instead of classmates'' personal records?'
    ),
    (
      7,
      'Summarize synthetic data with Pandas and NumPy, then visualize it with Matplotlib.',
      'Pandas organizes rows and columns, NumPy calculates values such as a mean, and Matplotlib draws a chart. The sample values are fictional; use synthetic or approved public data and label a chart so readers know what its axes mean.',
      'Create a clearly labeled chart from fictional practice-hour and quiz-score values. Do not use identifiable school records.',
      E'import numpy as np\nimport pandas as pd\nimport matplotlib.pyplot as plt\n\ndata = pd.DataFrame({\n    "practice_hours": [1, 2, 4],\n    "quiz_score": [7, 8, 10],\n})\nmean_score = np.mean(data["quiz_score"])\nprint(f"Mean synthetic score: {mean_score:.1f}")\nplt.plot(data["practice_hours"], data["quiz_score"], marker="o")\nplt.xlabel("Practice hours")\nplt.ylabel("Synthetic quiz score")\nplt.title("Practice hours and quiz score (fictional data)")\nplt.show()',
      'Change one fictional value and predict how the mean and chart will change. The original mean is 8.3. Keep the chart labels clear.',
      E'import numpy as np\nimport pandas as pd\nimport matplotlib.pyplot as plt\n\ndata = pd.DataFrame({\n    "practice_hours": [1, 2, 4],\n    "quiz_score": [7, 8, 10],\n})\nmean_score = np.mean(data["quiz_score"])\nprint(f"Mean synthetic score: {mean_score:.1f}")\nplt.plot(data["practice_hours"], data["quiz_score"], marker="o")\nplt.xlabel("Practice hours")\nplt.ylabel("Synthetic quiz score")\nplt.title("Practice hours and quiz score (fictional data)")\nplt.show()',
      'Which library calculated the mean, which library organized the table, and what do the chart axes represent?'
    ),
    (
      9,
      'Split synthetic data, train a classifier, evaluate held-out predictions, and make a prediction.',
      'A classifier learns labels from training examples. Keep a test set out of fitting so it can provide a fairer check on examples the model did not train on. This small, fictional temperature-and-fan dataset is for practice only; a classroom model is not a safety controller.',
      'Train and evaluate a simple model using synthetic temperature readings and fan labels. Never use this example to control real equipment.',
      E'from sklearn.metrics import accuracy_score\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.tree import DecisionTreeClassifier\n\n# Fictional readings: 0 means fan off; 1 means fan on.\nfeatures = [[18], [20], [22], [24], [26], [28], [30], [32]]\nfan_on = [0, 0, 0, 0, 1, 1, 1, 1]\nX_train, X_test, y_train, y_test = train_test_split(\n    features, fan_on, test_size=0.25, random_state=42, stratify=fan_on\n)\nmodel = DecisionTreeClassifier(max_depth=1, random_state=42)\nmodel.fit(X_train, y_train)\npredictions = model.predict(X_test)\nprint("Actual test labels:", y_test)\nprint("Predicted labels:", predictions.tolist())\nprint("Accuracy:", accuracy_score(y_test, predictions))\nprint("Fan label at 27 C:", model.predict([[27]])[0])',
      'Run the program and identify which rows were used for training and testing. Then change test_size to 0.5 and compare the number of test rows. Expected accuracy for the supplied synthetic threshold data is 1.0.',
      E'from sklearn.metrics import accuracy_score\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.tree import DecisionTreeClassifier\n\n# Fictional readings: 0 means fan off; 1 means fan on.\nfeatures = [[18], [20], [22], [24], [26], [28], [30], [32]]\nfan_on = [0, 0, 0, 0, 1, 1, 1, 1]\nX_train, X_test, y_train, y_test = train_test_split(\n    features, fan_on, test_size=0.25, random_state=42, stratify=fan_on\n)\nmodel = DecisionTreeClassifier(max_depth=1, random_state=42)\nmodel.fit(X_train, y_train)\npredictions = model.predict(X_test)\nprint("Actual test labels:", y_test)\nprint("Predicted labels:", predictions.tolist())\nprint("Accuracy:", accuracy_score(y_test, predictions))\nprint("Fan label at 27 C:", model.predict([[27]])[0])',
      'Why must the model be fitted only on training rows before accuracy is measured on the held-out test rows?'
    ),
    (
      10,
      'Adapt a train/test regression workflow to a second synthetic dataset and compare evaluation results.',
      'A second dataset helps you practise changing one part of a workflow at a time. This example predicts a fictional garden tank level from made-up rainfall readings. A small sample is useful for learning code, but it is not enough to make a real-world decision.',
      'Adapt the regression workflow with synthetic rainfall and tank-level values. Change one model choice, rerun it, and explain the limitation of the small sample.',
      E'from sklearn.linear_model import LinearRegression\nfrom sklearn.metrics import mean_absolute_error\nfrom sklearn.model_selection import train_test_split\n\n# Fictional rainfall and tank-level measurements for practice.\nrainfall_mm = [[0], [1], [2], [3], [4], [5], [6], [7]]\ntank_level_cm = [10, 12, 13, 16, 17, 20, 21, 24]\nX_train, X_test, y_train, y_test = train_test_split(\n    rainfall_mm, tank_level_cm, test_size=0.25, random_state=7\n)\nmodel = LinearRegression()\nmodel.fit(X_train, y_train)\npredictions = model.predict(X_test)\nprint("Mean absolute error:", mean_absolute_error(y_test, predictions))\nprint("Estimate at 8 mm:", model.predict([[8]])[0])',
      'Change test_size or random_state and rerun. Record the mean absolute error each time, and explain why a small test set can make the score vary.',
      E'from sklearn.linear_model import LinearRegression\nfrom sklearn.metrics import mean_absolute_error\nfrom sklearn.model_selection import train_test_split\n\n# Fictional rainfall and tank-level measurements for practice.\nrainfall_mm = [[0], [1], [2], [3], [4], [5], [6], [7]]\ntank_level_cm = [10, 12, 13, 16, 17, 20, 21, 24]\nX_train, X_test, y_train, y_test = train_test_split(\n    rainfall_mm, tank_level_cm, test_size=0.25, random_state=7\n)\nmodel = LinearRegression()\nmodel.fit(X_train, y_train)\npredictions = model.predict(X_test)\nprint("Mean absolute error:", mean_absolute_error(y_test, predictions))\nprint("Estimate at 8 mm:", model.predict([[8]])[0])',
      'Which single change did you test, and how did it affect the held-out score?'
    ),
    (
      11,
      'Plan and demonstrate an independent synthetic-data project using a complete train/test workflow.',
      'An independent project begins with a question, identifies input features and a target, then splits, trains, evaluates, and communicates a model. Start with fictional or approved public data; never include private student records. Treat predictions as evidence to discuss, not instructions for controlling equipment.',
      'Use the complete example as a starting point, then write a new question and replace the fictional sunlight and plant-growth values with a different safe practice dataset.',
      E'from sklearn.linear_model import LinearRegression\nfrom sklearn.metrics import mean_absolute_error\nfrom sklearn.model_selection import train_test_split\n\n# Fictional sunlight and plant-growth measurements.\nsunlight_hours = [[1], [2], [3], [4], [5], [6], [7], [8]]\ngrowth_cm = [2, 3, 3, 5, 6, 6, 8, 9]\nX_train, X_test, y_train, y_test = train_test_split(\n    sunlight_hours, growth_cm, test_size=0.25, random_state=11\n)\nmodel = LinearRegression()\nmodel.fit(X_train, y_train)\npredictions = model.predict(X_test)\nprint("Mean absolute error:", mean_absolute_error(y_test, predictions))\nprint("Estimate at 5 hours:", model.predict([[5]])[0])',
      'Run the complete example, then change the project question and use a different synthetic dataset. State your feature, target, test method, one limitation, and why the result should not be treated as a guarantee.',
      E'from sklearn.linear_model import LinearRegression\nfrom sklearn.metrics import mean_absolute_error\nfrom sklearn.model_selection import train_test_split\n\n# Fictional sunlight and plant-growth measurements.\nsunlight_hours = [[1], [2], [3], [4], [5], [6], [7], [8]]\ngrowth_cm = [2, 3, 3, 5, 6, 6, 8, 9]\nX_train, X_test, y_train, y_test = train_test_split(\n    sunlight_hours, growth_cm, test_size=0.25, random_state=11\n)\nmodel = LinearRegression()\nmodel.fit(X_train, y_train)\npredictions = model.predict(X_test)\nprint("Mean absolute error:", mean_absolute_error(y_test, predictions))\nprint("Estimate at 5 hours:", model.predict([[5]])[0])',
      'What was your project question, what data did you use, and what limitation should a reader keep in mind?'
    )
)
update public.academy_lessons lesson
set content = coalesce(lesson.content, '{}'::jsonb) || jsonb_build_object(
  'goal', revisions.goal,
  'explanation', revisions.explanation,
  'paragraphs', jsonb_build_array(revisions.explanation),
  'project', revisions.project,
  'examples', jsonb_build_array(revisions.example),
  'activities', jsonb_build_array(revisions.activity),
  'starter_code', revisions.starter_code,
  'reflection', revisions.reflection
)
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
join revisions on revisions.week_number = week.week_number
where lesson.week_id = week.id
  and lesson.lesson_number = 1
  and course.slug = 'python-for-ai-machine-learning';
