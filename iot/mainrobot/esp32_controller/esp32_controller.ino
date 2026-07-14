//=========================================
// ESP8266 (NodeMCU 1.0) WiFi Controller for mainrobot.ino
//
// Wiring (NodeMCU <-> Arduino):
//   D6 / GPIO12 (TX) -> Arduino D2  (SoftwareSerial RX)
//   D5 / GPIO14 (RX) <- Arduino D11 (SoftwareSerial TX)
//   GND <-> GND
//
// NodeMCU's only hardware UART (D3/GPIO1 TX, D0-ish RX) is tied to the
// USB/programming port, so we use SoftwareSerial on D5/D6 to talk to the
// Arduino instead, same as the Arduino side.
//
// Board joins your home WiFi (WIFI_SSID/WIFI_PASSWORD below). Watch the
// Serial Monitor at boot for the IP it's assigned (e.g. http://192.168.1.x)
// and open that from your phone, as long as it's on the same WiFi network.
//=========================================

#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <SoftwareSerial.h>

#define ARD_RX D5  // GPIO14, NodeMCU RX <- Arduino D11 TX
#define ARD_TX D6  // GPIO12, NodeMCU TX -> Arduino D2  RX
SoftwareSerial ardSerial(ARD_RX, ARD_TX);

const char *WIFI_SSID = "Airtel_clem_6061";
const char *WIFI_PASSWORD = "clem6061";

ESP8266WebServer server(80);

const char PAGE[] PROGMEM = R"HTML(
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>VineetBot</title>
  <style>
    body { font-family: sans-serif; text-align: center; background: #111; color: #eee; margin: 0; padding: 20px; }
    h1 { font-size: 1.3em; }
    .grid { display: grid; grid-template-columns: repeat(3, 80px); grid-gap: 10px; justify-content: center; margin: 20px auto; }
    button { font-size: 1.5em; padding: 20px 0; border: none; border-radius: 10px; background: #2a7; color: #fff; }
    button:active { background: #1a5; }
    #stop { background: #c33; }
    #stop:active { background: #a11; }
    .mode { margin-top: 20px; }
    .mode button { width: 120px; font-size: 1em; padding: 12px 0; background: #444; }
    .mode button.active { background: #37c; }
  </style>
</head>
<body>
  <h1>VineetBot Control</h1>
  <div class="grid">
    <div></div>
    <button ontouchstart="cmd('F')" ontouchend="cmd('S')" onmousedown="cmd('F')" onmouseup="cmd('S')">&#8593;</button>
    <div></div>
    <button ontouchstart="cmd('L')" ontouchend="cmd('S')" onmousedown="cmd('L')" onmouseup="cmd('S')">&#8592;</button>
    <button id="stop" onclick="cmd('S')">&#9632;</button>
    <button ontouchstart="cmd('R')" ontouchend="cmd('S')" onmousedown="cmd('R')" onmouseup="cmd('S')">&#8594;</button>
    <div></div>
    <button ontouchstart="cmd('B')" ontouchend="cmd('S')" onmousedown="cmd('B')" onmouseup="cmd('S')">&#8595;</button>
    <div></div>
  </div>
  <div class="mode">
    <button id="autoBtn" onclick="setMode('A')">AUTO</button>
    <button id="manualBtn" class="active" onclick="setMode('M')">MANUAL</button>
  </div>
  <script>
    function cmd(c) {
      fetch('/cmd?c=' + c);
    }
    function setMode(m) {
      cmd(m);
      document.getElementById('autoBtn').classList.toggle('active', m === 'A');
      document.getElementById('manualBtn').classList.toggle('active', m === 'M');
    }
  </script>
</body>
</html>
)HTML";

void handleRoot() {
  Serial.print("GET / from ");
  Serial.println(server.client().remoteIP());
  server.send_P(200, "text/html", PAGE);
}

void handleCmd() {
  Serial.print("GET /cmd from ");
  Serial.print(server.client().remoteIP());
  if (server.hasArg("c")) {
    char c = server.arg("c")[0];
    Serial.print(" c=");
    Serial.println(c);
    ardSerial.write(c);
    ardSerial.write('\n');
  } else {
    Serial.println(" (no c arg)");
  }
  server.send(200, "text/plain", "OK");
}

void setup() {
  Serial.begin(115200);
  ardSerial.begin(9600);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
  }

  Serial.print("Connected. Open http://");
  Serial.println(WiFi.localIP());

  server.on("/", handleRoot);
  server.on("/cmd", handleCmd);
  server.onNotFound([]() {
    Serial.print("404 ");
    Serial.print(server.uri());
    Serial.print(" from ");
    Serial.println(server.client().remoteIP());
    server.send(404, "text/plain", "Not found");
  });
  server.begin();
}

void loop() {
  server.handleClient();
}
