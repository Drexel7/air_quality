#include <Arduino.h>
#include <Wire.h>
#include <DHT.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// ========================== WIFI CONFIGURATION ==========================
const char* ssid = "Robert7";
const char* password = "123456789";

// ========================== API CONFIGURATION ==========================
const char* localApiEndpoint = "http://192.168.159.69:3000/api/sensor-data";          // Local backend
const char* railwayApiEndpoint = "https://airquality-robert.up.railway.app/api/sensor-data";  // Railway backend

// ========================== DEVICE CONFIGURATION ==========================
const char* deviceId = "field_1_debug";
const char* location = "Field Station 1 - Debug Mode";

// ========================== SENSOR CONFIGURATION ==========================
#define DHT22_PIN 4
#define DHTTYPE DHT22

// ========================== TIMING ==========================
#define READING_INTERVAL 10000  // 10 seconds for faster debugging

// ========================== SENSOR OBJECTS ==========================
DHT dht22(DHT22_PIN, DHTTYPE);

// ========================== VARIABLES ==========================
unsigned long lastReading = 0;
unsigned long lastWiFiCheck = 0;
int failedAttempts = 0;
int readingCount = 0;

// Stats tracking
int localSuccessCount = 0;
int railwaySuccessCount = 0;
int localFailCount = 0;
int railwayFailCount = 0;

void setup() {
  Serial.begin(115200);
  delay(2000); // Longer delay for serial monitor to connect
  
  Serial.println();
  Serial.println("========================================");
  Serial.println("=== DUAL BACKEND AIR QUALITY SENSOR ===");
  Serial.println("========================================");
  
  // Test DHT22 first
  Serial.println("Initializing DHT22...");
  dht22.begin();
  delay(2000); // DHT22 needs time to stabilize
  Serial.println("DHT22 initialized, testing...");
  
  // Test DHT22 readings
  for (int i = 0; i < 3; i++) {
    Serial.printf("DHT22 Test %d:\n", i + 1);
    float temp = dht22.readTemperature();
    float hum = dht22.readHumidity();
    
    Serial.printf("  Raw Temperature: %.2f°C\n", temp);
    Serial.printf("  Raw Humidity: %.2f%%\n", hum);
    Serial.printf("  Temperature isnan: %s\n", isnan(temp) ? "YES" : "NO");
    Serial.printf("  Humidity isnan: %s\n", isnan(hum) ? "YES" : "NO");
    
    if (!isnan(temp) && !isnan(hum)) {
      Serial.println("  ✅ DHT22 working!");
      break;
    } else {
      Serial.println("  ❌ DHT22 read error!");
      if (i < 2) {
        Serial.println("  Waiting 3 seconds...");
        delay(3000);
      }
    }
  }
  
  // Connect to WiFi
  Serial.println("\nConnecting to WiFi...");
  connectToWiFi();
  
  Serial.println("\nSetup complete. Starting dual backend mode...");
  Serial.printf("Will send data every %d seconds\n", READING_INTERVAL / 1000);
  Serial.printf("Local Endpoint: %s\n", localApiEndpoint);
  Serial.printf("Railway Endpoint: %s\n", railwayApiEndpoint);
  Serial.println("========================================");
}

void loop() {
  // Check WiFi connection every 30 seconds
  if (millis() - lastWiFiCheck > 30000) {
    checkWiFiConnection();
    lastWiFiCheck = millis();
  }
  
  // Read and send data at specified interval
  if (millis() - lastReading > READING_INTERVAL) {
    readAndSendData();
    lastReading = millis();
  }
  
  delay(1000);
}

void connectToWiFi() {
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.printf("✅ WiFi Connected!\n");
    Serial.printf("   IP Address: %s\n", WiFi.localIP().toString().c_str());
    Serial.printf("   Signal Strength: %d dBm\n", WiFi.RSSI());
    Serial.printf("   Gateway: %s\n", WiFi.gatewayIP().toString().c_str());
  } else {
    Serial.println("\n❌ Failed to connect to WiFi!");
    Serial.println("Check your WiFi credentials!");
  }
}

void checkWiFiConnection() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi disconnected. Attempting to reconnect...");
    connectToWiFi();
  } else {
    Serial.printf("WiFi OK - Signal: %d dBm\n", WiFi.RSSI());
  }
}

void readAndSendData() {
  readingCount++;
  Serial.println();
  Serial.printf("=== READING #%d ===\n", readingCount);
  
  // Create JSON payload
  JsonDocument doc;
  
  // Add device information
  doc["device_id"] = deviceId;
  doc["location"] = location;
  doc["reading_count"] = readingCount;
  doc["uptime_seconds"] = millis() / 1000;
  
  // Read DHT22 with detailed debugging
  Serial.println("Reading DHT22...");
  float rawTemp = dht22.readTemperature();
  float rawHum = dht22.readHumidity();
  
  Serial.printf("Raw readings: Temp=%.2f°C, Hum=%.2f%%\n", rawTemp, rawHum);
  
  if (!isnan(rawTemp) && !isnan(rawHum)) {
    // Apply calibration
    float correctedTemp = rawTemp - 5.0; // Your calibration offset
    float correctedTempF = correctedTemp * 1.8 + 32.0; // Convert to Fahrenheit
    
    doc["temperature_c"] = round(correctedTemp * 10) / 10.0;
    doc["temperature_f"] = round(correctedTempF * 10) / 10.0;
    doc["humidity"] = round(rawHum * 10) / 10.0;
    
    Serial.printf("✅ DHT22 Success: %.1f°C (%.1f°F), %.1f%%\n", correctedTemp, correctedTempF, rawHum);
  } else {
    Serial.println("❌ DHT22 Read Error!");
    doc["temperature_c"] = nullptr;
    doc["temperature_f"] = nullptr;
    doc["humidity"] = nullptr;
    
    // Try to diagnose the issue
    if (isnan(rawTemp)) Serial.println("   Temperature reading failed");
    if (isnan(rawHum)) Serial.println("   Humidity reading failed");
  }
  
  // Add fake air quality data for testing (since ENS160 might be problematic)
  doc["aqi"] = 1 + (readingCount % 3); // Cycling between 1-3
  doc["tvoc"] = 100 + (readingCount * 10); // Increasing TVOC
  doc["eco2"] = 400 + (readingCount * 5); // Increasing eCO2
  
  // Convert to JSON string
  String jsonString;
  serializeJson(doc, jsonString);
  
  Serial.println("📤 Sending to both backends...");
  Serial.printf("Payload: %s\n", jsonString.c_str());
  
  // Send to local backend
  bool localSuccess = sendDataToBackend(localApiEndpoint, jsonString, "LOCAL");
  
  // Send to Railway backend
  bool railwaySuccess = sendDataToBackend(railwayApiEndpoint, jsonString, "RAILWAY");
  
  // Update success/failure counters
  if (localSuccess) localSuccessCount++; else localFailCount++;
  if (railwaySuccess) railwaySuccessCount++; else railwayFailCount++;
  
  // Display results summary
  Serial.println();
  Serial.println("=== SEND RESULTS SUMMARY ===");
  Serial.printf("Local:   %s (Success: %d, Fails: %d)\n", 
                localSuccess ? "✅ SUCCESS" : "❌ FAILED", 
                localSuccessCount, localFailCount);
  Serial.printf("Railway: %s (Success: %d, Fails: %d)\n", 
                railwaySuccess ? "✅ SUCCESS" : "❌ FAILED", 
                railwaySuccessCount, railwayFailCount);
  
  // Calculate success rates
  int totalLocal = localSuccessCount + localFailCount;
  int totalRailway = railwaySuccessCount + railwayFailCount;
  
  if (totalLocal > 0) {
    Serial.printf("Local Success Rate: %.1f%%\n", (float)localSuccessCount / totalLocal * 100);
  }
  if (totalRailway > 0) {
    Serial.printf("Railway Success Rate: %.1f%%\n", (float)railwaySuccessCount / totalRailway * 100);
  }
  
  Serial.println("============================");
  Serial.println("--- End Reading ---");
}

bool sendDataToBackend(const char* endpoint, const String& jsonData, const char* backendName) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.printf("❌ %s: No WiFi connection\n", backendName);
    return false;
  }
  
  HTTPClient http;
  http.begin(endpoint);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(10000); // 10 second timeout
  
  Serial.printf("📡 %s: Sending to %s\n", backendName, endpoint);
  
  int httpResponseCode = http.POST(jsonData);
  
  if (httpResponseCode > 0) {
    String response = http.getString();
    Serial.printf("✅ %s: HTTP %d - %s\n", backendName, httpResponseCode, response.c_str());
    http.end();
    return (httpResponseCode == 200 || httpResponseCode == 201);
  } else {
    Serial.printf("❌ %s: HTTP Error %d", backendName, httpResponseCode);
    
    // Get more detailed error info
    if (httpResponseCode == HTTPC_ERROR_CONNECTION_REFUSED) {
      Serial.printf(" (Connection refused - check if %s backend is running)\n", backendName);
    } else if (httpResponseCode == HTTPC_ERROR_CONNECTION_LOST) {
      Serial.printf(" (Connection lost - network issue)\n");
    } else if (httpResponseCode == HTTPC_ERROR_NO_HTTP_SERVER) {
      Serial.printf(" (No HTTP server - check endpoint URL)\n");
    } else {
      Serial.printf(" (%s)\n", http.errorToString(httpResponseCode).c_str());
    }
    
    http.end();
    return false;
  }
}