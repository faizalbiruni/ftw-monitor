// FTW Monitor — contoh sketch sensor suhu kiosk (ESP32 + MLX90614)
// Sudah diuji kompilasi untuk board "ESP32 Dev Module" (esp32:esp32:esp32).
// Ganti 4 konstanta di bawah sebelum mengunggah ke board.
//
// Wiring MLX90614: VIN -> 3V3, GND -> GND, SDA -> GPIO21, SCL -> GPIO22
// Mengirim ke server lokal: POST /api/readings (lihat README.md bagian 5)

#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <Adafruit_MLX90614.h>

Adafruit_MLX90614 mlx = Adafruit_MLX90614();

const char* WIFI_SSID  = "NAMA_WIFI";
const char* WIFI_PASS  = "PASSWORD_WIFI";
const char* SERVER_URL = "http://192.168.1.10:3000/api/readings";  // ganti IP LAN PC server
const char* API_KEY    = "rahasia-kiosk";
const char* DEVICE_ID  = "kiosk-01";
const char* KARTU      = "04:A1:2F:9C";  // kartu RFID petugas yang sedang diukur

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);                 // SDA=GPIO21, SCL=GPIO22
  if (!mlx.begin()) {
    Serial.println("Sensor MLX90614 tidak terdeteksi, cek wiring!");
  }
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Menghubungkan ke Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("IP ESP32: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  float suhu = mlx.readObjectTempC();
  Serial.print("Suhu objek: ");
  Serial.println(suhu, 1);

  if (WiFi.status() == WL_CONNECTED && suhu > 30.0 && suhu < 45.0) {
    HTTPClient http;
    http.begin(SERVER_URL);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-API-Key", API_KEY);
    String body = String("{\"device_id\":\"") + DEVICE_ID +
                  "\",\"kartu\":\"" + KARTU +
                  "\",\"suhu\":" + String(suhu, 1) + "}";
    int code = http.POST(body);
    Serial.print("HTTP POST -> ");
    Serial.println(code);
    http.end();
  }
  delay(5000);
}
