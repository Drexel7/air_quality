import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { safeNumber } from '../../utils/functions';

const EnvironmentalTab = ({ chartData, latestReading }) => {

  const tempC = safeNumber(latestReading.temperature_c);
  const humidity = safeNumber(latestReading.humidity);

  const safeTemp = tempC !== null ? tempC.toFixed(1) : '--';
  const safeHumidity = humidity !== null ? humidity.toFixed(0) : '--';

  return (
    <>
      <h2 className="page-title">Monitorizare mediu ambiant</h2>
      
      <div className="cards-grid-large">
        <div className="sensor-card-large">
          <div className="card-header-large">
            <div>
              <h3 className="card-title">Temperatură</h3>
              <p className="card-subtitle">Temperatura ambiantă curentă</p>
            </div>
            <span className="card-icon-large">🌡️</span>
          </div>
          <div className="card-values">
            <span className="card-value-large text-temperature">{safeTemp}</span>
            <span className="card-unit">°C</span>
          </div>
        </div>

        <div className="sensor-card-large">
          <div className="card-header-large">
            <div>
              <h3 className="card-title">Umiditate</h3>
              <p className="card-subtitle">Nivelul umidității relative</p>
            </div>
            <span className="card-icon-large">💧</span>
          </div>
          <div className="card-values">
            <span className="card-value-large text-humidity">{safeHumidity}</span>
            <span className="card-unit">%</span>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-container">
          <h3 className="chart-title">Condiții ambientale în timp</h3>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis dataKey="time" stroke="#9CA3AF" />
              <YAxis yAxisId="temp" orientation="left" stroke="#EF4444" />
              <YAxis yAxisId="humidity" orientation="right" stroke="#3B82F6" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#374151', 
                  border: '1px solid #6B7280',
                  borderRadius: '8px',
                  color: '#E5E7EB'
                }} 
              />
              <Legend />
              <Line yAxisId="temp" type="monotone" dataKey="temperature" stroke="#EF4444" strokeWidth={3} name="Temperatură (°C)" />
              <Line yAxisId="humidity" type="monotone" dataKey="humidity" stroke="#3B82F6" strokeWidth={3} name="Umiditate (%)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="health-guidelines">
        <h3 className="chart-title">Ghid sănătate mediu ambiant</h3>
        <div className="guidelines-grid">
          <div className="guideline-item good">
            <div className="guideline-title good">Temperatură optimă</div>
            <div className="guideline-description good">20-24°C pentru confort în interior</div>
          </div>
          <div className="guideline-item moderate">
            <div className="guideline-title moderate">Umiditate optimă</div>
            <div className="guideline-description moderate">40-60% umiditate relativă previne mucegaiul și acarienii</div>
          </div>
          <div className="guideline-item unhealthy-sensitive">
            <div className="guideline-title unhealthy-sensitive">Temperatură ridicată</div>
            <div className="guideline-description unhealthy-sensitive">Peste 27°C poate cauza disconfort</div>
          </div>
          <div className="guideline-item unhealthy">
            <div className="guideline-title unhealthy">Umiditate problematică</div>
            <div className="guideline-description unhealthy">Sub 30% sau peste 70% poate afecta sănătatea</div>
          </div>
        </div>
      </div>
    </>
  );
};

export default EnvironmentalTab;