//=========================================
// Arduino Obstacle Avoidance Robot
// Motors Polarity Inverted
//
// ESP8266 (NodeMCU) link (SoftwareSerial):
//   Arduino D2  <- NodeMCU D6 / GPIO12 (TX)
//   Arduino D11 -> NodeMCU D5 / GPIO14 (RX)
//   GND <-> GND
//
// Commands from ESP8266 (single char, newline-terminated):
//   F/B/L/R/S  - manual drive (forces MANUAL mode)
//   A          - switch to AUTO (obstacle avoidance)
//   M          - switch to MANUAL (stops motors, waits for drive cmds)
//=========================================

#include <SoftwareSerial.h>

#define ESP_RX 2   // Arduino D2  <- ESP32 TX2
#define ESP_TX 11  // Arduino D11 -> ESP32 RX2
SoftwareSerial espSerial(ESP_RX, ESP_TX);

enum Mode { AUTO, MANUAL };
Mode mode = AUTO;

// L298N
#define ENA 5
#define IN1 8
#define IN2 7

#define ENB 6
#define IN3 4
#define IN4 3

// Ultrasonic
#define TRIG 9
#define ECHO 10

const int SPEED = 180;
const int TURN_SPEED = 180;
const int SAFE_DISTANCE = 20;   // cm

void setup() {

  Serial.begin(9600);
  espSerial.begin(9600);

  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);

  pinMode(ENB, OUTPUT);
  pinMode(IN3, OUTPUT);
  pinMode(IN4, OUTPUT);

  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);

  stopRobot();
}

void loop() {

  handleEspCommands();

  if (mode == MANUAL) {
    // Motors are driven directly by handleEspCommands(); nothing to do here.
    delay(20);
    return;
  }

  float distance = getDistance();

  Serial.print("Distance: ");
  Serial.print(distance);
  Serial.println(" cm");

  if (distance == 0 || distance > SAFE_DISTANCE) {

    forward();

  } else {

    stopRobot();
    delay(200);

    reverse();
    delay(400);

    stopRobot();
    delay(200);

    rightTurn();
    delay(450);

    stopRobot();
    delay(150);
  }

  delay(50);
}

//====================================
// ESP32 command handling
//====================================

void handleEspCommands() {

  while (espSerial.available()) {

    char cmd = espSerial.read();

    switch (cmd) {
      case 'F': mode = MANUAL; forward();   break;
      case 'B': mode = MANUAL; reverse();   break;
      case 'L': mode = MANUAL; rightTurn(); break;
      case 'R': mode = MANUAL; leftTurn();  break;
      case 'S': mode = MANUAL; stopRobot(); break;
      case 'A': mode = AUTO;   stopRobot(); break;
      case 'M': mode = MANUAL; stopRobot(); break;
      default: break; // ignore newlines / unknown chars
    }
  }
}

//====================================
// Ultrasonic
//====================================

float getDistance() {

  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);

  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);

  digitalWrite(TRIG, LOW);

  long duration = pulseIn(ECHO, HIGH, 30000);

  if (duration == 0)
    return 0;

  return duration * 0.0343 / 2.0;
}

//====================================
// FORWARD (Inverted)
//====================================

void forward() {

  digitalWrite(IN1, LOW);
  digitalWrite(IN2, HIGH);

  digitalWrite(IN3, LOW);
  digitalWrite(IN4, HIGH);

  analogWrite(ENA, SPEED);
  analogWrite(ENB, SPEED);
}

//====================================
// REVERSE (Inverted)
//====================================

void reverse() {

  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);

  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);

  analogWrite(ENA, SPEED);
  analogWrite(ENB, SPEED);
}

//====================================
// RIGHT TURN (Pivot)
//====================================

void rightTurn() {

  // Left wheel backward
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, HIGH);

  // Right wheel forward
  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);

  analogWrite(ENA, TURN_SPEED);
  analogWrite(ENB, TURN_SPEED);
}

//====================================
// LEFT TURN (Pivot)
//====================================

void leftTurn() {

  // Left wheel forward
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);

  // Right wheel backward
  digitalWrite(IN3, LOW);
  digitalWrite(IN4, HIGH);

  analogWrite(ENA, TURN_SPEED);
  analogWrite(ENB, TURN_SPEED);
}

//====================================
// STOP
//====================================

void stopRobot() {

  analogWrite(ENA, 0);
  analogWrite(ENB, 0);

  digitalWrite(IN1, LOW);
  digitalWrite(IN2, LOW);

  digitalWrite(IN3, LOW);
  digitalWrite(IN4, LOW);
}