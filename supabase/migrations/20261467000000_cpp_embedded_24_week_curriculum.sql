-- Align C++ & Embedded Systems with the approved 24-week, four-lesson plan.
--
-- Existing lesson rows are retained for progress/history. The fifth lesson
-- from the previous five-per-week syllabus is archived rather than deleted.
-- The first four rows in each week become the published curriculum lessons.

update public.academy_courses
set duration_weeks = 24,
    title = 'C++ & Embedded Systems',
    description = 'A 24-week practical programme taking learners from C++ fundamentals through Arduino, sensors, automation, ESP32, IoT, and robotics.',
    published = true,
    updated_at = now()
where slug = 'cpp-embedded-robotics';

with curriculum(week_number, title, module_name, description) as (
  values
    (1, 'Introduction to C++', 'C++ programming fundamentals', 'Start with programming, embedded systems, Arduino IDE, and setup/loop.'),
    (2, 'Variables and Data Types', 'C++ programming fundamentals', 'Represent readings and states with clear C++ data types.'),
    (3, 'Operators and Expressions', 'C++ programming fundamentals', 'Calculate, compare, and combine embedded-system values.'),
    (4, 'Decision Making', 'C++ programming fundamentals', 'Make hardware decisions with conditions and thresholds.'),
    (5, 'Loops and Repetition', 'C++ programming fundamentals', 'Repeat checks and actions safely in embedded programs.'),
    (6, 'Functions and Code Organisation', 'C++ programming fundamentals', 'Build reusable functions for a programmable traffic-light simulator.'),
    (7, 'Introduction to Arduino', 'Arduino and electronics', 'Understand Arduino Uno, pins, uploads, and troubleshooting.'),
    (8, 'LEDs and Digital Outputs', 'Arduino and electronics', 'Build LED circuits and a traffic-light system.'),
    (9, 'Push Buttons and Digital Inputs', 'Arduino and electronics', 'Read buttons and build a button-controlled LED system.'),
    (10, 'Analog Inputs and Sensors', 'Arduino and electronics', 'Read potentiometers and create sensor-controlled outputs.'),
    (11, 'Buzzers and Sound', 'Arduino and electronics', 'Use tone and buttons to build an electronic alarm.'),
    (12, 'Displays and User Interaction', 'Arduino and electronics', 'Display sensor readings on a 16x2 LCD.'),
    (13, 'Understanding Sensors', 'Sensors, communication and automation', 'Use temperature and light sensors in an environmental monitor.'),
    (14, 'Distance and Motion Detection', 'Sensors, communication and automation', 'Measure distance and detect obstacles with ultrasonic and IR sensors.'),
    (15, 'Motors and Actuators', 'Sensors, communication and automation', 'Control DC and servo motors in an automatic-door prototype.'),
    (16, 'Relays and Automation', 'Sensors, communication and automation', 'Switch loads safely with relays and build automatic lighting.'),
    (17, 'Serial Communication', 'Sensors, communication and automation', 'Send and receive commands through the Serial Monitor.'),
    (18, 'Introduction to Wireless Communication', 'Sensors, communication and automation', 'Introduce Bluetooth, ESP32, and wireless data exchange.'),
    (19, 'ESP32 Development', 'ESP32, robotics and intelligent systems', 'Set up ESP32, control outputs, and read sensors.'),
    (20, 'Internet of Things', 'ESP32, robotics and intelligent systems', 'Connect ESP32 to Wi-Fi and build a monitoring dashboard.'),
    (21, 'Introduction to Robotics', 'ESP32, robotics and intelligent systems', 'Understand robot components, drivers, and a two-wheel robot.'),
    (22, 'Robot Navigation', 'ESP32, robotics and intelligent systems', 'Build obstacle avoidance and line-following behaviours.'),
    (23, 'Integrated Embedded Systems', 'ESP32, robotics and intelligent systems', 'Combine sensors and actuators into a tested system.'),
    (24, 'Final Engineering Project', 'ESP32, robotics and intelligent systems', 'Design, build, test, and present a real-world embedded system.')
)
update public.academy_weeks week
set title = curriculum.title,
    description = curriculum.description,
    published = true,
    sort_order = curriculum.week_number
from curriculum
cross join public.academy_courses course
where course.slug = 'cpp-embedded-robotics'
  and week.course_id = course.id
  and week.week_number = curriculum.week_number;

-- Keep historical fifth lessons, but remove them from the active curriculum.
update public.academy_lessons lesson
set published = false,
    status = 'archived'
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
where lesson.week_id = week.id
  and course.slug = 'cpp-embedded-robotics'
  and lesson.lesson_number > 4;

with lesson_titles(week_number, lesson_number, title) as (
  values
    (1,1,'What is programming and C++?'),(1,2,'Introduction to embedded systems'),(1,3,'Set up Arduino IDE and write your first C++ program'),(1,4,'Program structure: setup() and loop()'),
    (2,1,'Understanding variables'),(2,2,'Integers, floats, characters and Boolean values'),(2,3,'Constants and naming conventions'),(2,4,'Displaying values using Serial Monitor'),
    (3,1,'Arithmetic operators'),(3,2,'Comparison operators'),(3,3,'Logical operators'),(3,4,'Assignment operators and expressions'),
    (4,1,'Introduction to conditional statements'),(4,2,'Using if and else'),(4,3,'Using else if and nested conditions'),(4,4,'Practical decision-making programs'),
    (5,1,'Understanding loops'),(5,2,'The for loop'),(5,3,'The while loop'),(5,4,'break and continue'),
    (6,1,'Understanding functions'),(6,2,'Function parameters and arguments'),(6,3,'Return values'),(6,4,'Reusable functions: traffic-light simulator'),
    (7,1,'What is Arduino?'),(7,2,'Understanding Arduino Uno components'),(7,3,'Digital pins and analog pins'),(7,4,'Uploading programs and troubleshooting'),
    (8,1,'Understanding LEDs and resistors'),(8,2,'Connecting LEDs to Arduino'),(8,3,'Controlling LEDs with digitalWrite()'),(8,4,'Build a traffic-light system'),
    (9,1,'Understanding push buttons'),(9,2,'Connecting buttons to Arduino'),(9,3,'Reading inputs with digitalRead()'),(9,4,'Build a button-controlled LED system'),
    (10,1,'Understanding analog signals'),(10,2,'Using analogRead()'),(10,3,'Introduction to potentiometers'),(10,4,'Build a sensor-controlled LED system'),
    (11,1,'Introduction to buzzers'),(11,2,'Generating sound using tone()'),(11,3,'Controlling sound with buttons'),(11,4,'Build a simple electronic alarm'),
    (12,1,'Introduction to LCD displays'),(12,2,'Connecting a 16x2 LCD'),(12,3,'Displaying sensor readings'),(12,4,'Build a digital information display'),
    (13,1,'What are sensors?'),(13,2,'Introduction to temperature sensors'),(13,3,'Introduction to light sensors'),(13,4,'Build an environmental monitoring system'),
    (14,1,'Introduction to ultrasonic sensors'),(14,2,'Measuring distance'),(14,3,'Introduction to infrared sensors'),(14,4,'Build an automatic obstacle detector'),
    (15,1,'Understanding DC motors'),(15,2,'Introduction to servo motors'),(15,3,'Controlling servo positions'),(15,4,'Build an automatic door prototype'),
    (16,1,'Understanding relays'),(16,2,'Connecting a relay module'),(16,3,'Controlling electrical devices safely'),(16,4,'Build an automatic lighting prototype'),
    (17,1,'Understanding serial communication'),(17,2,'Sending data through Serial Monitor'),(17,3,'Receiving commands from a computer'),(17,4,'Build a computer-controlled Arduino system'),
    (18,1,'Understanding wireless communication'),(18,2,'Introduction to Bluetooth'),(18,3,'Introduction to ESP32'),(18,4,'Send and receive data wirelessly'),
    (19,1,'Introduction to ESP32 architecture'),(19,2,'Set up the ESP32 development environment'),(19,3,'Control LEDs and buttons'),(19,4,'Read sensor data using ESP32'),
    (20,1,'Understanding IoT'),(20,2,'Connect ESP32 to Wi-Fi'),(20,3,'Send sensor data over the network'),(20,4,'Build an IoT monitoring dashboard'),
    (21,1,'What is robotics?'),(21,2,'Understanding robot components'),(21,3,'Motor drivers and motor control'),(21,4,'Build a basic two-wheel robot'),
    (22,1,'Understanding robot movement'),(22,2,'Obstacle avoidance'),(22,3,'Introduction to line-following sensors'),(22,4,'Build a simple line-following robot'),
    (23,1,'Combining multiple sensors'),(23,2,'Combining sensors and actuators'),(23,3,'Structured embedded programs'),(23,4,'Test and debug an integrated system'),
    (24,1,'Identify a real-world problem'),(24,2,'Design the circuit and system architecture'),(24,3,'Build and test the prototype'),(24,4,'Project demonstration and presentation')
)
update public.academy_lessons lesson
set title = lesson_titles.title,
    slug = 'cpp-week-' || lesson_titles.week_number || '-lesson-' || lesson_titles.lesson_number,
    objectives = array[
      'Explain the main idea in ' || lesson_titles.title,
      'Write or modify a C++ example connected to the lesson',
      'Test the result and record what you observed'
    ],
    content = coalesce(lesson.content, '{}'::jsonb) ||
      jsonb_build_object(
        'module', case
          when lesson_titles.week_number between 1 and 6
            then 'C++ programming fundamentals'
          when lesson_titles.week_number between 7 and 12
            then 'Arduino and electronics'
          when lesson_titles.week_number between 13 and 18
            then 'Sensors, communication and automation'
          else 'ESP32, robotics and intelligent systems'
        end,
        'practical_ratio', '70% practical experimentation and debugging',
        'components', jsonb_build_array('Arduino Uno or compatible board', 'Breadboard', 'Jumper wires', 'USB cable'),
        'wiring', jsonb_build_array('Disconnect power before changing wiring.', 'Follow the pin labels in the circuit diagram supplied by your teacher.'),
        'safety', jsonb_build_array('Use low-voltage USB or battery power only.', 'Never connect mains electricity directly to the Arduino.', 'Disconnect power before rewiring.'),
        'practical_exercise', 'Build, test, and document a small working circuit related to ' || lesson_titles.title || '.',
        'verification', jsonb_build_array('Circuit powers safely', 'Expected output or movement occurs', 'Student records one observation and one debugging step')
      ),
    published = true,
    status = 'published',
    sort_order = lesson_titles.lesson_number
from lesson_titles
join public.academy_weeks week on week.week_number = lesson_titles.week_number
cross join public.academy_courses course
where lesson.week_id = week.id
  and course.slug = 'cpp-embedded-robotics'
  and week.course_id = course.id
  and lesson.lesson_number = lesson_titles.lesson_number;

do $$
begin
  if (
    select count(*)
    from public.academy_lessons lesson
    join public.academy_weeks week on week.id = lesson.week_id
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'cpp-embedded-robotics'
      and lesson.published
      and week.published
  ) <> 96 then
    raise exception 'C++ embedded course must have exactly 96 published lessons';
  end if;
end;
$$;

update public.academy_lessons
set prerequisite_lesson_id = null
where published = false
  and week_id in (
    select week.id
    from public.academy_weeks week
    join public.academy_courses course on course.id = week.course_id
    where course.slug = 'cpp-embedded-robotics'
  );

with ordered as (
  select
    lesson.id,
    lag(lesson.id) over (
      order by week.week_number, lesson.lesson_number, lesson.id
    ) as previous_id
  from public.academy_lessons lesson
  join public.academy_weeks week on week.id = lesson.week_id
  join public.academy_courses course on course.id = week.course_id
  where course.slug = 'cpp-embedded-robotics'
    and lesson.published
)
update public.academy_lessons lesson
set prerequisite_lesson_id = ordered.previous_id
from ordered
where lesson.id = ordered.id;

notify pgrst, 'reload schema';
