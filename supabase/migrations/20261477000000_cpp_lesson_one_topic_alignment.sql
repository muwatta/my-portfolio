-- Align each C++ lesson-one explanation and code example with the current
-- 24-week course plan. Earlier repair content followed a different syllabus,
-- so several otherwise valid examples were attached to unrelated lesson titles.
-- Update content only; lesson IDs, progress, assessments, and safety metadata
-- remain unchanged.

with curriculum(week_number, explanation, example) as (
  values
    (1, $$A C++ program gives the computer precise instructions. A first program includes the input/output library, defines main(), prints a message, and returns a success code.$$,
      $$#include <iostream>
int main() {
  std::cout << "Hello, embedded systems!" << '\n';
  return 0;
}$$),
    (2, $$A variable has a name and a type. Choose a type that can represent the value you need; integer division and limited numeric ranges can otherwise produce surprising results.$$,
      $$#include <iostream>
int main() {
  int samples = 4;
  float voltage = 2.5f;
  char status = 'R';
  bool alarm = false;
  std::cout << samples << " " << voltage << " " << status << " " << alarm << '\n';
  return 0;
}$$),
    (3, $$Operators calculate values and compare them. Comparisons produce true or false, and logical operators combine those results for later decisions.$$,
      $$#include <iostream>
int main() {
  int reading = 620;
  bool isDry = reading < 400;
  bool inRange = reading >= 0 && reading <= 1023;
  std::cout << isDry << " " << inRange << '\n';
  return 0;
}$$),
    (4, $$An if/else statement selects a path based on a condition. Test values on both sides of the threshold, including the threshold itself, to check boundary behavior.$$,
      $$#include <iostream>
int main() {
  int lightLevel = 35;
  if (lightLevel < 50) {
    std::cout << "Dark: request light\n";
  } else {
    std::cout << "Bright enough\n";
  }
  return 0;
}$$),
    (5, $$Loops repeat a block of code. A for loop suits a known number of repetitions; a while loop repeats while a condition remains true, so make sure its condition can eventually change.$$,
      $$#include <iostream>
int main() {
  for (int check = 1; check <= 3; ++check) {
    std::cout << "Reading " << check << '\n';
  }
  return 0;
}$$),
    (6, $$Functions give a reusable block of code a name. Parameters carry inputs into the function, and a return value carries a result back to its caller.$$,
      $$#include <iostream>
int doubleReading(int reading) {
  return reading * 2;
}
int main() {
  std::cout << doubleReading(12) << '\n';
  return 0;
}$$),
    (7, $$An Arduino sketch uses setup() for one-time configuration and loop() for repeated work. Configure each pin before using it, and confirm the selected pin against the exact board documentation.$$,
      $$void setup() {
  Serial.begin(9600);
}
void loop() {
  Serial.println("Sketch is running");
  delay(1000);
}$$),
    (8, $$A digital output is set HIGH or LOW. An LED needs an appropriate series resistor, and the board's output-current limits must be respected.$$,
      $$const int ledPin = LED_BUILTIN;
void setup() {
  pinMode(ledPin, OUTPUT);
}
void loop() {
  digitalWrite(ledPin, HIGH);
  delay(500);
  digitalWrite(ledPin, LOW);
  delay(500);
}$$),
    (9, $$A digital input reports a HIGH or LOW state. INPUT_PULLUP enables an internal pull-up; a button connected between the input pin and GND reads LOW when pressed.$$,
      $$const int buttonPin = 2;
const int ledPin = LED_BUILTIN;
void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
}
void loop() {
  bool pressed = digitalRead(buttonPin) == LOW;
  digitalWrite(ledPin, pressed ? HIGH : LOW);
}$$),
    (10, $$An analog input converts a voltage within the board's allowed range to a number. The resolution and voltage limits depend on the exact board, so check its documentation before connecting a sensor.$$,
      $$const int sensorPin = A0;
void setup() {
  Serial.begin(9600);
}
void loop() {
  int sensorValue = analogRead(sensorPin);
  Serial.println(sensorValue);
  delay(250);
}$$),
    (11, $$A passive piezo buzzer can produce a tone when driven with tone(). Check the component type and board pin limits; disconnect power before changing a physical circuit.$$,
      $$const int buzzerPin = 8;
void setup() {}
void loop() {
  tone(buzzerPin, 440, 300);
  delay(500);
}$$),
    (12, $$A character LCD uses a library and the pin mapping required by its wiring. This example uses Arduino's LiquidCrystal library for a compatible 16-column, 2-row display.$$,
      $$#include <LiquidCrystal.h>
LiquidCrystal lcd(12, 11, 5, 4, 3, 2);
void setup() {
  lcd.begin(16, 2);
  lcd.print("System ready");
}
void loop() {}$$),
    (13, $$Sensors convert physical conditions into signals. Read a value, record the units and conditions, and consult the specific sensor's datasheet before interpreting or wiring it.$$,
      $$const int sensorPin = A0;
void setup() {
  Serial.begin(9600);
}
void loop() {
  int rawReading = analogRead(sensorPin);
  Serial.print("Raw sensor reading: ");
  Serial.println(rawReading);
  delay(500);
}$$),
    (14, $$An ultrasonic module estimates distance from the time an echo takes to return. A timeout avoids waiting indefinitely; the module's voltage requirements and pin behavior must match the board.$$,
      $$const int triggerPin = 9;
const int echoPin = 10;
void setup() {
  pinMode(triggerPin, OUTPUT);
  pinMode(echoPin, INPUT);
  Serial.begin(9600);
}
void loop() {
  digitalWrite(triggerPin, LOW);
  delayMicroseconds(2);
  digitalWrite(triggerPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(triggerPin, LOW);
  unsigned long duration = pulseIn(echoPin, HIGH, 30000UL);
  if (duration == 0) {
    Serial.println("No echo within timeout");
  } else {
    float distanceCm = duration * 0.0343f / 2.0f;
    Serial.println(distanceCm);
  }
  delay(100);
}$$),
    (15, $$Actuators create movement or other physical effects. A servo needs a compatible supply and a common ground with the controller; avoid powering a load from a board pin.$$,
      $$#include <Servo.h>
Servo testServo;
void setup() {
  testServo.attach(9);
}
void loop() {
  testServo.write(30);
  delay(500);
  testServo.write(90);
  delay(500);
}$$),
    (16, $$A relay lets a controller switch a separate circuit, but module input polarity varies. Determine the active level from the exact module documentation and use only a documented low-voltage demonstration load; never connect mains voltage as a student exercise.$$,
      $$#include <iostream>
int main() {
  bool requestedOn = true;
  std::cout << "Requested relay state: "
            << (requestedOn ? "ON" : "OFF") << '\n';
  std::cout << "Before wiring a module, confirm its active level and load limits.\n";
  return 0;
}$$),
    (17, $$Serial communication sends and receives bytes between the board and a computer. Start the interface at a known baud rate and configure the Serial Monitor to use the same rate.$$,
      $$void setup() {
  Serial.begin(9600);
  Serial.println("Enter one character:");
}
void loop() {
  if (Serial.available() > 0) {
    char command = Serial.read();
    Serial.print("Received: ");
    Serial.println(command);
  }
}$$),
    (18, $$Wireless features and APIs differ by module and board. BluetoothSerial is for supported ESP32 boards with Bluetooth Classic; not every ESP32 variant supports that feature.$$,
      $$#include "BluetoothSerial.h"
BluetoothSerial classroomLink;
void setup() {
  Serial.begin(115200);
  classroomLink.begin("ClassroomDevice");
}
void loop() {
  if (classroomLink.available()) {
    char received = classroomLink.read();
    Serial.println(received);
  }
}$$),
    (19, $$ESP32 pin capabilities vary by board. Confirm the board's pinout and avoid pins reserved for flash, input-only pins when an output is needed, and pins with bootstrapping constraints.$$,
      $$const int outputPin = 2; // Example only; verify this pin for your ESP32 board.
void setup() {
  pinMode(outputPin, OUTPUT);
}
void loop() {
  digitalWrite(outputPin, HIGH);
  delay(500);
  digitalWrite(outputPin, LOW);
  delay(500);
}$$),
    (20, $$An IoT device connects readings to a network service. Keep Wi-Fi credentials out of shared or published sketches, store them in a local untracked secrets file, and report connection failures instead of assuming success.$$,
      $$// IoT connection flow (pseudocode):
// 1. Load Wi-Fi credentials from a private local configuration.
// 2. Attempt to connect and check the connection status.
// 3. Send readings only after a connection is confirmed.
// Never publish real network credentials in a sketch.$$),
    (21, $$A mobile robot needs a motor driver between its controller and motors. The driver must match the motor voltage and current; first test the movement decision as software, then follow the exact kit instructions for physical tests.$$,
      $$#include <iostream>
int main() {
  bool moveForward = true;
  bool moveBackward = false;
  if (moveForward && !moveBackward) {
    std::cout << "Decision: request forward movement\n";
  } else {
    std::cout << "Decision: stop and check the requested state\n";
  }
  return 0;
}$$),
    (22, $$Navigation combines sensing, a decision, and movement. A distance threshold is only a starting point; treat invalid readings as a reason to stop, and validate sensor behavior before moving a robot.$$,
      $$#include <iostream>
bool shouldStop(float distanceCm, bool readingValid) {
  return !readingValid || distanceCm < 20.0f;
}
int main() {
  float distanceCm = 35.0f;
  bool readingValid = true;
  std::cout << (shouldStop(distanceCm, readingValid) ? "Stop" : "Path clear") << '\n';
  return 0;
}$$),
    (23, $$An integrated system needs clear interfaces between sensor reading, decision logic, and outputs. Test each part independently, then test the whole system against its requirements.$$,
      $$const int sensorPin = A0;
const int alertPin = LED_BUILTIN;
bool shouldAlert(int reading, int threshold) {
  return reading < threshold;
}
void setup() {
  pinMode(alertPin, OUTPUT);
  Serial.begin(9600);
}
void loop() {
  int reading = analogRead(sensorPin);
  bool alert = shouldAlert(reading, 400);
  digitalWrite(alertPin, alert ? HIGH : LOW);
  Serial.println(alert ? "Alert" : "Normal");
  delay(250);
}$$),
    (24, $$A final engineering project starts with a measurable problem and requirements. Plan the inputs, decisions, outputs, and safe tests before building; document results and limitations honestly.$$,
      $$struct Reading {
  int value;
  bool valid;
};
bool meetsRequirement(const Reading& reading, int threshold) {
  return reading.valid && reading.value < threshold;
}
void setup() {
  Serial.begin(9600);
}
void loop() {
  Reading sample{320, true};
  Serial.println(meetsRequirement(sample, 400) ? "Requirement met" : "Check system");
  delay(1000);
}$$)
)
update public.academy_lessons lesson
set content = coalesce(lesson.content, '{}'::jsonb) || jsonb_build_object(
  'explanation', curriculum.explanation,
  'paragraphs', jsonb_build_array(
    curriculum.explanation,
    'Predict the result before testing. Change one value at a time and record the observation. For physical hardware, follow the exact board and component documentation and the teacher-approved safety procedure.'
  ),
  'examples', jsonb_build_array(curriculum.example)
)
from public.academy_weeks week
join public.academy_courses course on course.id = week.course_id
join curriculum on curriculum.week_number = week.week_number
where lesson.week_id = week.id
  and course.slug = 'cpp-embedded-robotics'
  and lesson.lesson_number = 1
  and lesson.published
  and week.published;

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
      and lesson.lesson_number = 1
      and week.week_number between 1 and 24
      and lesson.content -> 'examples' is not null
      and jsonb_array_length(lesson.content -> 'examples') > 0
  ) <> 24 then
    raise exception 'C++ lesson-one topic alignment must cover all 24 weeks';
  end if;
end;
$$;

notify pgrst, 'reload schema';
