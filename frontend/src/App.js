import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const API_BASE_URL = 'http://localhost:3000';

function App() {
  const [sensorData, setSensorData] = useState([]);
  const [devices, setDevices] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('Fetching data from:', `${API_BASE_URL}/api/latest`);
      
      const dataResponse = await axios.get(`${API_BASE_URL}/api/latest`);
      console.log('Data response:', dataResponse.data);
      
      const devicesResponse = await axios.get(`${API_BASE_URL}/api/devices`);
      console.log('Devices response:', devicesResponse.data);
      
      setSensorData(dataResponse.data.data || []);
      setDevices(devicesResponse.data.devices || []);
      
      setIsConnected(true);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error fetching data:', error);
      setError(error.message);
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Safe data extraction with fallbacks
  const latestReading = sensorData[0] || {};
  console.log('Latest reading:', latestReading);

  // Safe value extraction - handle both strings and numbers
  const safeNumber = (value) => {
    if (value === null || value === undefined) return null;
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return isNaN(num) ? null : num;
  };

  const tempC = safeNumber(latestReading.temperature_c);
  const tempF = safeNumber(latestReading.temperature_f);
  const humidity = safeNumber(latestReading.humidity);
  const aqi = safeNumber(latestReading.aqi);
  const tvoc = safeNumber(latestReading.tvoc);
  const eco2 = safeNumber(latestReading.eco2);

  const safeTemp = tempC !== null ? tempC.toFixed(1) : '--';
  const safeTempF = tempF !== null ? tempF.toFixed(1) : '--';
  const safeHumidity = humidity !== null ? humidity.toFixed(0) : '--';
  const safeAqi = aqi !== null ? aqi : '--';
  const safeTvoc = tvoc !== null ? tvoc : '--';
  const safeEco2 = eco2 !== null ? eco2 : '--';

  // Safe chart data preparation
  const chartData = sensorData.slice().reverse().map((reading) => {
    const timestamp = reading.server_timestamp ? new Date(reading.server_timestamp) : new Date();
    return {
      time: timestamp.toLocaleTimeString(),
      temperature: safeNumber(reading.temperature_c) || 0,
      humidity: safeNumber(reading.humidity) || 0,
      aqi: safeNumber(reading.aqi) || 0,
      tvoc: safeNumber(reading.tvoc) || 0,
      eco2: safeNumber(reading.eco2) || 0,
    };
  });

  const getAQILevel = (aqi) => {
    const numAqi = safeNumber(aqi) || 0;
    if (numAqi <= 1) return { level: 'Good', color: '#10B981' };
    if (numAqi <= 2) return { level: 'Moderate', color: '#F59E0B' };
    if (numAqi <= 3) return { level: 'Unhealthy for Sensitive', color: '#F97316' };
    if (numAqi <= 4) return { level: 'Unhealthy', color: '#EF4444' };
    return { level: 'Very Unhealthy', color: '#8B5CF6' };
  };

  const aqiInfo = getAQILevel(latestReading.aqi);

  // Show error state
  if (error && !isConnected) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#1a1a1a', color: 'white', padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', backgroundColor: '#2a2a2a', padding: '40px', borderRadius: '12px', border: '1px solid #444' }}>
          <h2 style={{ color: '#EF4444', marginBottom: '20px' }}>🔴 Connection Error</h2>
          <p style={{ color: '#9CA3AF', marginBottom: '20px' }}>
            Cannot connect to the backend server.<br/>
            Make sure your backend is running on port 3000.
          </p>
          <p style={{ color: '#6B7280', fontSize: '14px', marginBottom: '20px' }}>
            Error: {error}
          </p>
          <button
            onClick={fetchData}
            style={{
              padding: '10px 20px',
              backgroundColor: '#2563EB',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            🔄 Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#1a1a1a', color: 'white', padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ fontSize: '36px', fontWeight: 'bold', color: '#60A5FA', margin: 0 }}>
            🌫️ Air Quality Monitor
          </h1>
          <p style={{ color: '#9CA3AF', marginTop: '10px' }}>Real-time environmental monitoring dashboard</p>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{ 
            padding: '10px 15px', 
            borderRadius: '8px', 
            backgroundColor: isConnected ? '#065F46' : '#7F1D1D',
            color: isConnected ? '#10B981' : '#EF4444'
          }}>
            {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
          </div>
          
          <button
            onClick={fetchData}
            disabled={isLoading}
            style={{
              padding: '10px 20px',
              backgroundColor: '#2563EB',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              opacity: isLoading ? 0.5 : 1
            }}
          >
            {isLoading ? '⟳ Loading...' : '↻ Refresh'}
          </button>
        </div>
      </div>

      {/* Status Info */}
      {lastUpdate && (
        <div style={{ marginBottom: '30px', color: '#9CA3AF', fontSize: '14px' }}>
          Last updated: {lastUpdate.toLocaleString()} | Active devices: {devices.length} | Records: {sensorData.length}
        </div>
      )}

      {/* Debug Info */}
      {process.env.NODE_ENV === 'development' && (
        <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: '#2a2a2a', borderRadius: '8px', fontSize: '12px', color: '#9CA3AF' }}>
          Debug: temp_c={tempC}, temp_f={tempF}, humidity={humidity}, aqi={aqi} | Raw: {JSON.stringify(latestReading).substring(0, 200)}...
        </div>
      )}

      {/* Dashboard Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        {/* Temperature Card */}
        <div style={{ backgroundColor: '#2a2a2a', borderRadius: '12px', padding: '24px', border: '1px solid #444' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ fontSize: '32px' }}>🌡️</div>
            <span style={{ fontSize: '28px', fontWeight: 'bold', color: '#EF4444' }}>
              {safeTemp}°C
            </span>
          </div>
          <h3 style={{ color: '#D1D5DB', fontWeight: '500', margin: 0 }}>Temperature</h3>
          <p style={{ color: '#6B7280', fontSize: '14px', marginTop: '4px' }}>
            {safeTempF !== '--' ? `${safeTempF}°F` : 'Current ambient temperature'}
          </p>
        </div>

        {/* Humidity Card */}
        <div style={{ backgroundColor: '#2a2a2a', borderRadius: '12px', padding: '24px', border: '1px solid #444' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ fontSize: '32px' }}>💧</div>
            <span style={{ fontSize: '28px', fontWeight: 'bold', color: '#3B82F6' }}>
              {safeHumidity}%
            </span>
          </div>
          <h3 style={{ color: '#D1D5DB', fontWeight: '500', margin: 0 }}>Humidity</h3>
          <p style={{ color: '#6B7280', fontSize: '14px', marginTop: '4px' }}>Relative humidity level</p>
        </div>

        {/* AQI Card */}
        <div style={{ backgroundColor: '#2a2a2a', borderRadius: '12px', padding: '24px', border: '1px solid #444' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ fontSize: '32px' }}>🌬️</div>
            <span style={{ fontSize: '28px', fontWeight: 'bold', color: aqiInfo.color }}>
              {safeAqi}
            </span>
          </div>
          <h3 style={{ color: '#D1D5DB', fontWeight: '500', margin: 0 }}>Air Quality Index</h3>
          <p style={{ fontSize: '14px', marginTop: '4px', color: aqiInfo.color }}>{aqiInfo.level}</p>
        </div>

        {/* TVOC Card */}
        <div style={{ backgroundColor: '#2a2a2a', borderRadius: '12px', padding: '24px', border: '1px solid #444' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ fontSize: '32px' }}>⚡</div>
            <span style={{ fontSize: '28px', fontWeight: 'bold', color: '#8B5CF6' }}>
              {safeTvoc}
            </span>
          </div>
          <h3 style={{ color: '#D1D5DB', fontWeight: '500', margin: 0 }}>TVOC</h3>
          <p style={{ color: '#6B7280', fontSize: '14px', marginTop: '4px' }}>Total Volatile Organic Compounds (ppb)</p>
        </div>

        {/* eCO2 Card */}
        <div style={{ backgroundColor: '#2a2a2a', borderRadius: '12px', padding: '24px', border: '1px solid #444' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ fontSize: '32px' }}>🌱</div>
            <span style={{ fontSize: '28px', fontWeight: 'bold', color: '#10B981' }}>
              {safeEco2}
            </span>
          </div>
          <h3 style={{ color: '#D1D5DB', fontWeight: '500', margin: 0 }}>eCO2</h3>
          <p style={{ color: '#6B7280', fontSize: '14px', marginTop: '4px' }}>Equivalent CO2 (ppm)</p>
        </div>
      </div>

      {/* Charts Section - Only show if we have data */}
      {chartData.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))', gap: '24px', marginBottom: '30px' }}>
          {/* Temperature & Humidity Chart */}
          <div style={{ backgroundColor: '#2a2a2a', borderRadius: '12px', padding: '24px', border: '1px solid #444' }}>
            <h3 style={{ fontSize: '20px', fontWeight: '600', color: '#E5E7EB', marginBottom: '16px' }}>
              Temperature & Humidity
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="time" stroke="#9CA3AF" fontSize={12} />
                <YAxis stroke="#9CA3AF" fontSize={12} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="temperature" 
                  stroke="#EF4444" 
                  strokeWidth={2}
                  name="Temperature (°C)"
                />
                <Line 
                  type="monotone" 
                  dataKey="humidity" 
                  stroke="#3B82F6" 
                  strokeWidth={2}
                  name="Humidity (%)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Air Quality Chart */}
          <div style={{ backgroundColor: '#2a2a2a', borderRadius: '12px', padding: '24px', border: '1px solid #444' }}>
            <h3 style={{ fontSize: '20px', fontWeight: '600', color: '#E5E7EB', marginBottom: '16px' }}>
              Air Quality Metrics
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="time" stroke="#9CA3AF" fontSize={12} />
                <YAxis stroke="#9CA3AF" fontSize={12} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="aqi" 
                  stroke="#10B981" 
                  strokeWidth={2}
                  name="AQI"
                />
                <Line 
                  type="monotone" 
                  dataKey="tvoc" 
                  stroke="#8B5CF6" 
                  strokeWidth={2}
                  name="TVOC"
                />
                <Line 
                  type="monotone" 
                  dataKey="eco2" 
                  stroke="#F59E0B" 
                  strokeWidth={2}
                  name="eCO2"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Devices Table */}
      <div style={{ backgroundColor: '#2a2a2a', borderRadius: '12px', padding: '24px', border: '1px solid #444' }}>
        <h3 style={{ fontSize: '20px', fontWeight: '600', color: '#E5E7EB', marginBottom: '16px' }}>
          Connected Devices
        </h3>
        {devices.length === 0 ? (
          <p style={{ color: '#9CA3AF' }}>No devices connected yet. Send some test data!</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #374151' }}>
                  <th style={{ paddingBottom: '12px', color: '#D1D5DB' }}>Device ID</th>
                  <th style={{ paddingBottom: '12px', color: '#D1D5DB' }}>Location</th>
                  <th style={{ paddingBottom: '12px', color: '#D1D5DB' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device, index) => (
                  <tr key={index} style={{ borderBottom: '1px solid #374151' }}>
                    <td style={{ paddingTop: '12px', paddingBottom: '12px', color: '#E5E7EB' }}>
                      {device.device_id}
                    </td>
                    <td style={{ paddingTop: '12px', paddingBottom: '12px', color: '#9CA3AF' }}>
                      {device.location || 'Unknown'}
                    </td>
                    <td style={{ paddingTop: '12px', paddingBottom: '12px' }}>
                      <span style={{
                        padding: '4px 8px',
                        backgroundColor: '#065F46',
                        color: '#10B981',
                        borderRadius: '4px',
                        fontSize: '12px'
                      }}>
                        🟢 Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Loading State */}
      {isLoading && sensorData.length === 0 && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: '#2a2a2a',
            padding: '24px',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <div style={{ fontSize: '24px', animation: 'spin 1s linear infinite' }}>⟳</div>
            <span style={{ color: '#E5E7EB' }}>Loading data...</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;