import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getAQILevel, getPM25Level, safeNumber } from '../../utils/functions';

const OverviewTab = ({ 
  sensorData, 
  chartData, 
  alerts, 
  devices, 
  latestReading 
}) => {
 
  const tempC = safeNumber(latestReading.temperature_c);
  const humidity = safeNumber(latestReading.humidity);
  const aqi = safeNumber(latestReading.aqi);
  const pm25 = safeNumber(latestReading.pm2_5_std);
  const safeTemp = tempC !== null ? tempC.toFixed(1) : '--';
  const safeHumidity = humidity !== null ? humidity.toFixed(0) : '--';
  const safeAqi = aqi !== null ? aqi : '--';
  const safePm25 = pm25 !== null ? pm25 : '--';

  const aqiInfo = getAQILevel(latestReading.aqi);
  const pm25Info = getPM25Level(latestReading.pm2_5_std);

  return (
    <>
      <h2 className="page-title">Tablou de bord - Rezumat general</h2>
      

      <div className="overview-cards-container">
        <div className="overview-card">
          <div className="overview-card-header">
            <div className="overview-card-info">
              <h3 className="overview-card-title">Stare generală</h3>
              <p className="overview-card-subtitle">Status sistem complet</p>
            </div>
            <div className="overview-card-icon">🎯</div>
          </div>
          <div className="overview-card-value-section">
            <div className="overview-main-value overview-optimal">Optimal</div>
          </div>
        </div>

        <div className="overview-card">
          <div className="overview-card-header">
            <div className="overview-card-info">
              <h3 className="overview-card-title">Calitate aer</h3>
              <p className="overview-card-subtitle" style={{ color: aqiInfo.color }}>{aqiInfo.level}</p>
            </div>
            <div className="overview-card-icon">🌬️</div>
          </div>
          <div className="overview-card-value-section">
            <div className="overview-main-value" style={{ color: aqiInfo.color }}>
              {safeAqi}
              <span className="overview-unit">AQI</span>
            </div>
          </div>
        </div>

        <div className="overview-card">
          <div className="overview-card-header">
            <div className="overview-card-info">
              <h3 className="overview-card-title">Confort termic</h3>
              <p className="overview-card-subtitle">Temp: {safeTemp}°C | Umid: {safeHumidity}%</p>
            </div>
            <div className="overview-card-icon">🌡️</div>
          </div>
          <div className="overview-card-value-section">
            <div className="overview-main-value overview-good">Confortabil</div>
          </div>
        </div>

        <div className="overview-card">
          <div className="overview-card-header">
            <div className="overview-card-info">
              <h3 className="overview-card-title">Poluare PM</h3>
              <p className="overview-card-subtitle" style={{ color: pm25Info.color }}>{pm25Info.level}</p>
            </div>
            <div className="overview-card-icon">🌫️</div>
          </div>
          <div className="overview-card-value-section">
            <div className="overview-main-value" style={{ color: pm25Info.color }}>
              {safePm25}
              <span className="overview-unit">μg/m³</span>
            </div>
          </div>
        </div>

        


      </div>

      <div className="charts-grid">
        <div className="chart-container">
          <h3 className="chart-title">Sumar toți parametrii</h3>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis dataKey="time" stroke="#9CA3AF" />
              <YAxis yAxisId="left" orientation="left" stroke="#EF4444" />
              <YAxis yAxisId="right" orientation="right" stroke="#3B82F6" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#374151', 
                  border: '1px solid #6B7280',
                  borderRadius: '8px',
                  color: '#E5E7EB'
                }} 
              />
              <Legend />
              <Line yAxisId="left" type="monotone" dataKey="temperature" stroke="#EF4444" strokeWidth={2} name="Temp (°C)" />
              <Line yAxisId="right" type="monotone" dataKey="humidity" stroke="#3B82F6" strokeWidth={2} name="Umiditate (%)" />
              <Line yAxisId="left" type="monotone" dataKey="aqi" stroke="#10B981" strokeWidth={2} name="AQI" />
              <Line yAxisId="left" type="monotone" dataKey="pm25" stroke="#F59E0B" strokeWidth={2} name="PM2.5" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>


      <div className="overview-mini-cards">
        <div className="overview-mini-card">
          <div className="overview-mini-header">
            <h4 className="overview-mini-title">TVOC</h4>
            <span className="overview-mini-icon">💨</span>
          </div>
          <div className="overview-mini-value">
            <span className="overview-mini-number">{latestReading.tvoc || '--'}</span>
            <span className="overview-mini-unit">ppb</span>
          </div>
        </div>

        <div className="overview-mini-card">
          <div className="overview-mini-header">
            <h4 className="overview-mini-title">eCO2</h4>
            <span className="overview-mini-icon">🏭</span>
          </div>
          <div className="overview-mini-value">
            <span className="overview-mini-number">{latestReading.eco2 || '--'}</span>
            <span className="overview-mini-unit">ppm</span>
          </div>
        </div>

        <div className="overview-mini-card">
          <div className="overview-mini-header">
            <h4 className="overview-mini-title">PM10</h4>
            <span className="overview-mini-icon">💨</span>
          </div>
          <div className="overview-mini-value">
            <span className="overview-mini-number">{latestReading.pm10_std || '--'}</span>
            <span className="overview-mini-unit">μg/m³</span>
          </div>
        </div>

        <div className="overview-mini-card">
          <div className="overview-mini-header">
            <h4 className="overview-mini-title">PM2.5</h4>
            <span className="overview-mini-icon">💨</span>
          </div>
          <div className="overview-mini-value">
            <span className="overview-mini-number">{latestReading.pm2_5_std || '--'}</span>
            <span className="overview-mini-unit">μg/m³</span>
          </div>
        </div>
      </div>


      <div className="health-guidelines">
        <h3 className="chart-title">Rezumat stare sistem</h3>
        <div className="guidelines-grid">
          <div className="guideline-item good">
            <div className="guideline-title good">Mediu ambiant</div>
            <div className="guideline-description good">Temperatura și umiditatea în parametrii normali</div>
          </div>
          <div className="guideline-item moderate">
            <div className="guideline-title moderate">Calitate aer</div>
            <div className="guideline-description moderate">Indice AQI: {safeAqi} - {aqiInfo.level}</div>
          </div>
          
         
        </div>
      </div>
    </>
  );
};

export default OverviewTab;