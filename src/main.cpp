#include <Arduino.h>
#include <Wire.h>
#include <ScioSense_ENS16x.h>
#include <DHT.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include "Adafruit_PM25AQI.h"
#include <TinyGPS++.h>

// configurare WIFI 
const char* ssid = "Robert7";
const char* password = "123456789";

const char* apiEndpoint = "http://192.168.60.69:3000/api/sensor-data";

const char* deviceId = "esp32Wrover_licenta"; 
const char* location = "Camin";

// configurare senzori
#define I2C_ADDRESS 0x53
#define DHT22_PIN 4
#define DHTTYPE DHT22
#define USE_INTERRUPT
#define INTN 2

// senzor particule
#define PM25_RX_PIN 25  // PM5003 TX la ESP32 GPIO 25
#define PM25_TX_PIN 26  // PM5003 RX la ESP32 GPIO 26

// GPS Neo M8N pins
#define GPS_RX_PIN 16   // GPS TX la ESP32 GPIO 16
#define GPS_TX_PIN 17   // GPS RX la ESP32 GPIO 17
#define GPS_BAUD 9600

// calibrare senzor dht22 pt incalzire componente
#define TEMP_OFFSET_C -6.0
#define HUM_OFFSET 0.0

// interval citire
#define READING_INTERVAL 30000  // 30 sec intre date
#define RETRY_INTERVAL 5000     // 5 sec daca nu se reuseste, retry
#define GPS_TIMEOUT 5000        // 5 sec timeout pentru GPS

ENS160 ens160;
DHT dht22(DHT22_PIN, DHTTYPE);
Adafruit_PM25AQI pm25aqi = Adafruit_PM25AQI();
TinyGPSPlus gps;

// Serial pentru GPS
HardwareSerial gpsSerial(1);

unsigned long lastReading = 0;
unsigned long lastWiFiCheck = 0;
int failedAttempts = 0;

PM25_AQI_Data pm25data;

struct GPSData {
  bool isValid;
  double latitude;
  double longitude;
  double altitude;
  int satellites;
  String timestamp;
};

void initializeSensors();
void connectToWiFi();
void checkWiFiConnection();
void readAndSendData();
void sendDataToBackend(const JsonDocument& data);
void enterDeepSleep(int seconds);
bool readPM25Data();
GPSData readGPSData();

void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("=== Air Quality IoT Licenta ===");
  Serial.println("Citire Senzori: DHT22 + ENS160 + PMS5003 + GPS Neo M8N");
  
  // Initialize sensors
  initializeSensors();
  
  // Connect to WiFi
  connectToWiFi();
  
  Serial.println("Setup complete. Colectez datele...");
}

void loop() {
  // verificare wi-fi 30sec
  if (millis() - lastWiFiCheck > 30000) {
    checkWiFiConnection();
    lastWiFiCheck = millis();
  }
  
  // interval citire date
  if (millis() - lastReading > READING_INTERVAL) {
    readAndSendData();
    lastReading = millis();
  }
  
  delay(1000); 
}

void initializeSensors() {
  Serial.println("Initializare senzori...");
  
  // DHT22
  dht22.begin();
  Serial.println("DHT22 initialized");
  
  // ENS160
  ens160.enableDebugging(Serial);
  Wire.begin();
  ens160.begin(&Wire, I2C_ADDRESS);
  
  Serial.print("Initializare ENS160...");
  while (!ens160.init()) {
    Serial.print(".");
    delay(1000);
  }

#ifdef USE_INTERRUPT
  ens160.setInterruptPin(INTN);
  ens160.writeConfiguration(
      ENS16X_CONFIGURATION_INTERRUPT_ENABLE |
      ENS16X_CONFIGURATION_NEW_GENERAL_PURPOSE_DATA |
      ENS16X_CONFIGURATION_NEW_DATA);
#endif
  
  ens160.startStandardMeasure();
  Serial.println("ENS160 initialized ");
  
  // PMS5003 (folosind Serial2)
  Serial.print("Initializare PMS5003...");
  Serial2.begin(9600, SERIAL_8N1, PM25_RX_PIN, PM25_TX_PIN);
  
  if (!pm25aqi.begin_UART(&Serial2)) {
    Serial.println(" FAILED!");
    Serial.println("Nu s-a gasit PM2.5 sensor!");
  } else {
    Serial.println(" OK!");
    Serial.println("PMS5003 initialized ");
  }
  
  // GPS Neo M8N (folosind Serial1)
  Serial.print("Initializare GPS Neo M8N...");
  gpsSerial.begin(GPS_BAUD, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN);
  Serial.println(" OK!");
  Serial.println("GPS Serial1 started at 9600 baud");
  
  Serial.println("ALL sensors initialized ");
}

void connectToWiFi() {
  WiFi.begin(ssid, password);
  Serial.print("Conectat la WiFi");
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.print("Connected! IP: ");
    Serial.println(WiFi.localIP());
    Serial.print("Signal strength: ");
    Serial.println(WiFi.RSSI());
  } else {
    Serial.println("\nFailed to connect to WiFi!....");
  }
}

void checkWiFiConnection() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi disconnected. Attempting to reconnect...");
    connectToWiFi();
  }
}

bool readPM25Data() {
  if (!pm25aqi.read(&pm25data)) {
    Serial.println(" Nu s-a putut citi data PM5003 senzor");
    return false;
  }
  
  Serial.println("PMS5003 date:");
  Serial.printf("  PM1.0: %d μg/m³, PM2.5: %d μg/m³, PM10: %d μg/m³\n", 
                pm25data.pm10_standard, pm25data.pm25_standard, pm25data.pm100_standard);
  Serial.printf("  Particles >0.3μm: %d, >2.5μm: %d, >10μm: %d\n", 
                pm25data.particles_03um, pm25data.particles_25um, pm25data.particles_100um);
  
  return true;
}

GPSData readGPSData() {
  GPSData gpsData;
  gpsData.isValid = false;
  
  Serial.print("📍 Citire GPS...");
  
  unsigned long start = millis();
  bool dataReceived = false;
  
  // incerc sa citesc GPS pentru maxim GPS_TIMEOUT ms
  while (millis() - start < GPS_TIMEOUT) {
    while (gpsSerial.available() > 0) {
      if (gps.encode(gpsSerial.read())) {
        dataReceived = true;
      }
    }
    
    // daca am primit date GPS valide, ies din bucla
    if (gps.location.isValid() && gps.location.isUpdated()) {
      gpsData.isValid = true;
      gpsData.latitude = gps.location.lat();
      gpsData.longitude = gps.location.lng();
      gpsData.altitude = gps.altitude.isValid() ? gps.altitude.meters() : 0.0;
      gpsData.satellites = gps.satellites.isValid() ? gps.satellites.value() : 0;
      
      // construiesc timestamp-ul UTC
      if (gps.date.isValid() && gps.time.isValid()) {
        gpsData.timestamp = String(gps.date.year()) + "/" + 
                           String(gps.date.month()) + "/" + 
                           String(gps.date.day()) + "," + 
                           String(gps.time.hour()) + ":" + 
                           String(gps.time.minute()) + ":" + 
                           String(gps.time.second());
      }
      
      Serial.println(" SUCCESS!");
      Serial.printf("  LAT: %.6f, LONG: %.6f\n", gpsData.latitude, gpsData.longitude);
      Serial.printf("  ALT: %.1fm, Satellites: %d\n", gpsData.altitude, gpsData.satellites);
      if (gps.hdop.isValid()) {
        Serial.printf("  HDOP: %.2f\n", gps.hdop.value() / 100.0);
      }
      
      break;
    }
    
    delay(10); 
  }
  
  if (!gpsData.isValid) {
    if (dataReceived) {
      Serial.println(" TIMEOUT (date GPS primite dar invalide)");
    } else {
      Serial.println(" NO DATA (nu s-au primit date GPS)");
    }
  }
  
  return gpsData;
}

void readAndSendData() {
  Serial.println("\n--- Reading Sensors ---");
  
  // creare data object prin json
  JsonDocument doc;
  
  // informatii device
  doc["device_id"] = deviceId;
  doc["location"] = location;
  doc["timestamp"] = millis();
  doc["uptime"] = millis() / 1000;
  doc["wifi_rssi"] = WiFi.RSSI();
  
  // citire DHT22
  float rawHumi = dht22.readHumidity();
  float rawTempC = dht22.readTemperature();
  
  if (!isnan(rawTempC) && !isnan(rawHumi)) {
    float correctedTempC = rawTempC + TEMP_OFFSET_C;
    float correctedTempF = correctedTempC * 1.8 + 32.0;
    float correctedHumi = rawHumi + HUM_OFFSET;
    
    doc["temperature_c"] = round(correctedTempC * 10) / 10.0;
    doc["temperature_f"] = round(correctedTempF * 10) / 10.0;
    doc["humidity"] = round(correctedHumi * 10) / 10.0;
    
    Serial.printf("🌡️ DHT22: %.1f°C (%.1f°F), %.1f%%\n", 
                  correctedTempC, correctedTempF, correctedHumi);
  } else {
    Serial.println("DHT22 eroare citire!");
    doc["temperature_c"] = nullptr;
    doc["temperature_f"] = nullptr;
    doc["humidity"] = nullptr;
  }
  
  // Citire ENS160
  ens160.wait();
  
  if (ens160.update() == RESULT_OK && ens160.hasNewData()) {
    int aqi = (uint8_t)ens160.getAirQualityIndex_UBA();
    int tvoc = ens160.getTvoc();
    int eco2 = ens160.getEco2();
    
    doc["aqi"] = aqi;
    doc["tvoc"] = tvoc;
    doc["eco2"] = eco2;
    
    Serial.printf(" ENS160: AQI=%d, TVOC=%d ppb, eCO2=%d ppm\n", aqi, tvoc, eco2);
    
    // Valori rezistente interne ens160
    if (ens160.hasNewGeneralPurposeData()) {
      JsonObject raw = doc["raw_sensors"].to<JsonObject>();
      raw["rs0"] = ens160.getRs0();
      raw["rs1"] = ens160.getRs1();
      raw["rs2"] = ens160.getRs2();
      raw["rs3"] = ens160.getRs3();
    }
  } else {
    Serial.println(" ENS160 read error");
    doc["aqi"] = nullptr;
    doc["tvoc"] = nullptr;
    doc["eco2"] = nullptr;
  }
  
  // Citiri pm5003
  if (readPM25Data()) {
    doc["pm1_0_std"] = pm25data.pm10_standard;
    doc["pm2_5_std"] = pm25data.pm25_standard;
    doc["pm10_std"] = pm25data.pm100_standard;
    
    doc["pm1_0_env"] = pm25data.pm10_env;
    doc["pm2_5_env"] = pm25data.pm25_env;
    doc["pm10_env"] = pm25data.pm100_env;
    
    doc["particles_0_3um"] = pm25data.particles_03um;
    doc["particles_0_5um"] = pm25data.particles_05um;
    doc["particles_1_0um"] = pm25data.particles_10um;
    doc["particles_2_5um"] = pm25data.particles_25um;
    doc["particles_5_0um"] = pm25data.particles_50um;
    doc["particles_10um"] = pm25data.particles_100um;
    
    Serial.printf(" PM2.5 data included in transmission\n");
  } else {
    // daca nu merge senzorul, trimit valori nule
    doc["pm1_0_std"] = nullptr;
    doc["pm2_5_std"] = nullptr;
    doc["pm10_std"] = nullptr;
    doc["pm1_0_env"] = nullptr;
    doc["pm2_5_env"] = nullptr;
    doc["pm10_env"] = nullptr;
    doc["particles_0_3um"] = nullptr;
    doc["particles_0_5um"] = nullptr;
    doc["particles_1_0um"] = nullptr;
    doc["particles_2_5um"] = nullptr;
    doc["particles_5_0um"] = nullptr;
    doc["particles_10um"] = nullptr;
  }
  
  // citire GPS Neo M8N
  GPSData gpsInfo = readGPSData();
  
  if (gpsInfo.isValid) {
    doc["latitude"] = gpsInfo.latitude;
    doc["longitude"] = gpsInfo.longitude;
    doc["altitude"] = gpsInfo.altitude;
    doc["satellites"] = gpsInfo.satellites;
    doc["gps_valid"] = true;
    
    if (!gpsInfo.timestamp.isEmpty()) {
      doc["gps_timestamp"] = gpsInfo.timestamp;
    }
    
    Serial.printf(" GPS data included in transmission\n");
  } else {
    // GPS nu e disponibil sau nu are fix
    doc["latitude"] = nullptr;
    doc["longitude"] = nullptr;
    doc["altitude"] = nullptr;
    doc["satellites"] = nullptr;
    doc["gps_valid"] = false;
    
    Serial.printf("❌ GPS data not available\n");
  }
  
  // Trimit datele la backend
  sendDataToBackend(doc);
}

void sendDataToBackend(const JsonDocument& data) {
 if (WiFi.status() != WL_CONNECTED) {
   Serial.println("❌ No WiFi connection. Data not sent.");
   return;
 }
 
 // pregatesc cererea HTTP
 HTTPClient http;
 http.begin(apiEndpoint);
 http.addHeader("Content-Type", "application/json");
 
 // convertesc JSON-ul in string pentru trimitere
 String jsonString;
 serializeJson(data, jsonString);
 
 Serial.println(" Sending data to backend...");
 Serial.println("Payload: " + jsonString);
 
 // trimit datele prin POST
 int httpResponseCode = http.POST(jsonString);
 
 // verific raspunsul serverului
 if (httpResponseCode > 0) {
   String response = http.getString();
   Serial.printf("✅ HTTP Response: %d\n", httpResponseCode);
   Serial.println("Response: " + response);
   failedAttempts = 0; // resetez contorul
 } else {
   // gestionez erorile de conexiune
   failedAttempts++;
   Serial.printf("❌ HTTP Error: %d\n", httpResponseCode);
   Serial.printf("Failed attempts: %d\n", failedAttempts);
   
   // daca sunt prea multe esecuri, restartez ESP32
   if (failedAttempts > 10) {
     Serial.println("Too many failures. Restarting...");
     ESP.restart();
   }
 }
 
 http.end();
}

// functie pentru economie de baterie - deep sleep
void enterDeepSleep(int seconds) {
 Serial.printf("Entering deep sleep for %d seconds...\n", seconds);
 esp_sleep_enable_timer_wakeup(seconds * 1000000);

 esp_deep_sleep_start();
}