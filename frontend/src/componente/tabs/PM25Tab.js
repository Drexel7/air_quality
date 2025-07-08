import React from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area } from 'recharts';
import { getPM25Level, getPM10Level, getTrend, safeNumber } from '../../utils/functions';

const PM25Tab = ({ pm25ChartData, latestReading }) => {

  const pm1 = safeNumber(latestReading.pm1_0_std);
  const pm25 = safeNumber(latestReading.pm2_5_std);
  const pm10 = safeNumber(latestReading.pm10_std);

  const safePm1 = pm1 !== null ? pm1 : '--';
  const safePm25 = pm25 !== null ? pm25 : '--';
  const safePm10 = pm10 !== null ? pm10 : '--';

  const pm25Info = getPM25Level(latestReading.pm2_5_std);
  const pm10Info = getPM10Level(latestReading.pm10_std);
  const pm25Trend = getTrend(pm25ChartData, 'pm25');
  const pm10Trend = getTrend(pm25ChartData, 'pm10');
  const pm1Trend = getTrend(pm25ChartData, 'pm1');

  const pm25Value = safeNumber(latestReading.pm2_5_std) || 0;
  const pm10Value = safeNumber(latestReading.pm10_std) || 0;
  const pmRatio = pm10Value > 0 ? (pm25Value / pm10Value).toFixed(2) : 0;

  return (
    <>
      <h2 className="page-title">Analiza particulelor PM2.5</h2>
      
      <div className="cards-grid">
        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">PM1.0</h3>
              <p className="card-description">Particule fine ≤ 1.0μm {pm1Trend.direction}</p>
            </div>
            <span className="card-icon">🔍</span>
          </div>
          <div className="card-values">
            <span className="card-value text-pm25">{safePm1}</span>
            <span className="card-unit">μg/m³</span>
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">PM2.5</h3>
              <p className="card-description" style={{ color: pm25Info.color }}>
                {pm25Info.level} {pm25Trend.direction}
              </p>
            </div>
            <span className="card-icon">🌫️</span>
          </div>
          <div className="card-values">
            <span className="card-value" style={{ color: pm25Info.color }}>{safePm25}</span>
            <span className="card-unit">μg/m³</span>
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">PM10</h3>
              <p className="card-description" style={{ color: pm10Info.color }}>
                {pm10Info.level} {pm10Trend.direction}
              </p>
            </div>
            <span className="card-icon">💨</span>
          </div>
          <div className="card-values">
            <span className="card-value" style={{ color: pm10Info.color }}>{safePm10}</span>
            <span className="card-unit">μg/m³</span>
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Particule 0.3μm</h3>
              <p className="card-description">Particule ultra-fine</p>
            </div>
            <span className="card-icon">⚫</span>
          </div>
          <div className="card-values">
            <span className="card-value text-pm25">{latestReading.particles_0_3um || '--'}</span>
            <span className="card-unit">/0.1L</span>
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Particule 2.5μm</h3>
              <p className="card-description">Particule fine</p>
            </div>
            <span className="card-icon">🔴</span>
          </div>
          <div className="card-values">
            <span className="card-value text-pm25">{latestReading.particles_2_5um || '--'}</span>
            <span className="card-unit">/0.1L</span>
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Particule 10μm</h3>
              <p className="card-description">Particule grosiere</p>
            </div>
            <span className="card-icon">🟤</span>
          </div>
          <div className="card-values">
            <span className="card-value text-pm10">{latestReading.particles_10um || '--'}</span>
            <span className="card-unit">/0.1L</span>
          </div>
        </div>
      </div>

      

      <div className="charts-grid">
        <div className="chart-container">
          <h3 className="chart-title">Concentrații materie particulată</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={pm25ChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis dataKey="time" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#374151', 
                  border: '1px solid #6B7280',
                  borderRadius: '8px',
                  color: '#E5E7EB'
                }} 
              />
              <Legend />
              <Bar dataKey="pm1" fill="#60A5FA" name="PM1.0 (μg/m³)" />
              <Bar dataKey="pm25" fill="#F59E0B" name="PM2.5 (μg/m³)" />
              <Bar dataKey="pm10" fill="#8B5CF6" name="PM10 (μg/m³)" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container">
          <h3 className="chart-title">Numărul de particule (per 0.1L)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={pm25ChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis dataKey="time" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#374151', 
                  border: '1px solid #6B7280',
                  borderRadius: '8px',
                  color: '#E5E7EB'
                }} 
              />
              <Legend />
              <Line type="monotone" dataKey="particles_0_3um" stroke="#60A5FA" strokeWidth={2} name="particule 0.3μm" />
              <Line type="monotone" dataKey="particles_2_5um" stroke="#F59E0B" strokeWidth={2} name="particule 2.5μm" />
              <Line type="monotone" dataKey="particles_10um" stroke="#8B5CF6" strokeWidth={2} name="particule 10μm" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-container">
          <h3 className="chart-title">Analiza corelațiilor și trenduri PM</h3>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={pm25ChartData.slice(-50)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis dataKey="time" stroke="#9CA3AF" />
              <YAxis yAxisId="left" orientation="left" stroke="#F59E0B" />
              <YAxis yAxisId="right" orientation="right" stroke="#60A5FA" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#374151', 
                  border: '1px solid #6B7280',
                  borderRadius: '8px',
                  color: '#E5E7EB'
                }}
              />
              <Legend />
              <Area 
                yAxisId="left" 
                type="monotone" 
                dataKey="pm25" 
                fill="#F59E0B" 
                fillOpacity={0.3} 
                stroke="#F59E0B" 
                strokeWidth={3} 
                name="PM2.5 (μg/m³)" 
              />
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="particles_2_5um" 
                stroke="#60A5FA" 
                strokeWidth={2} 
                name="Particule 2.5μm (/0.1L)"
                dot={false}
              />
              <Line 
                yAxisId="left" 
                type="monotone" 
                dataKey="pm10" 
                stroke="#8B5CF6" 
                strokeWidth={2} 
                name="PM10 (μg/m³)"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
          
      <div className="alerts-container" style={{ marginBottom: '30px' }}>
        <h3 className="chart-title">Status analiza PM2.5</h3>
        <div className="alerts-list">
          <div className={`alert-item severity-${pm25Value > 35 ? 'medium' : 'low'}`}>
            <div className="alert-header">
              <div>
                <div className="alert-badges">
                  <span style={{ fontSize: '20px', marginRight: '8px' }}>📊</span>
                  <span className="alert-type">ANALIZA</span>
                </div>
                <h4 className="alert-device">Evaluare particule</h4>
              </div>
            </div>
            <div className="alert-message">
              <strong>PM2.5/PM10 Raport:</strong> {pmRatio} - 
              {pmRatio > 0.7 ? ' Predomină particulele fine (combustie, trafic)' : 
               pmRatio < 0.4 ? ' Predomină particulele grosiere (praf, construcții)' : 
               ' Distribuție echilibrată de particule'}
            </div>
            <div style={{ 
              marginTop: '12px', 
              padding: '8px', 
              backgroundColor: pm25Value > 35 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
              borderRadius: '6px',
              borderLeft: `3px solid ${pm25Value > 35 ? '#EF4444' : '#10B981'}`
            }}>
              <strong>Recomandare:</strong> 
              {pm25Value > 35 ? ' Limitați activitățile în aer liber, folosiți filtre HEPA' :
               pm25Value > 12 ? ' Monitorizați calitatea aerului, ventilați regulat' :
               ' Condițiile sunt bune pentru toate activitățile'}
            </div>
          </div>
        </div>
      </div>

          <div className="chart-explanation">
            <h4 className="explanation-title">📊 Interpretarea datelor</h4>
            <div className="explanation-content">
              <div className="explanation-section">
                <h5>🔍 Ce observăm:</h5>
                <p>Acest grafic combină concentrațiile de particule PM2.5 și PM10 cu numărul efectiv de particule detectate. 
                Corelația dintre aceste valori ne ajută să înțelegem composiția și densitatea particulelor din aer.</p>
              </div>
              
              <div className="explanation-section">
                <h5>📈 Trenduri importante:</h5>
                <ul>
                  <li><strong>Corelație directă:</strong> Atunci când numărul particulelor crește, crește și concentrația PM2.5</li>
                  <li><strong>Raportul PM2.5/PM10:</strong> Un raport ridicat ({pmRatio}) indică {pmRatio > 0.7 ? 'predominanța particulelor fine, mai periculoase' : 'distribuție echilibrată'}</li>
                  <li><strong>Variații temporale:</strong> Observați fluctuațiile pe parcursul zilei și identificați sursele de poluare</li>
                </ul>
              </div>
              
              <div className="explanation-section">
                <h5>⚠️ Semnificații pentru sănătate:</h5>
                <p>Particulele PM2.5 sunt cele mai periculoase deoarece pot pătrunde adânc în plămâni și în sistemul circulator. 
                Monitorizarea în timp real permite luarea de măsuri preventive atunci când valorile depășesc limitele recomandate.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="health-guidelines">
        <h3 className="chart-title">Ghid sănătate PM2.5 (Standarde OMS)</h3>
        <div className="guidelines-grid">
          <div className="guideline-item good">
            <div className="guideline-title good">Bună (0-12 μg/m³)</div>
            <div className="guideline-description good">Calitatea aerului este satisfăcătoare pentru majoritatea oamenilor</div>
          </div>
          <div className="guideline-item moderate">
            <div className="guideline-title moderate">Moderată (12-35 μg/m³)</div>
            <div className="guideline-description moderate">Acceptabilă; persoanele sensibile ar trebui să limiteze expunerea în exterior</div>
          </div>
          <div className="guideline-item unhealthy-sensitive">
            <div className="guideline-title unhealthy-sensitive">Nesănătoasă pentru sensibili (35-55 μg/m³)</div>
            <div className="guideline-description unhealthy-sensitive">Grupurile sensibile pot experimenta efecte asupra sănătății</div>
          </div>
          <div className="guideline-item unhealthy">
            <div className="guideline-title unhealthy">Nesănătoasă (55+ μg/m³)</div>
            <div className="guideline-description unhealthy">Toată lumea poate experimenta efecte asupra sănătății</div>
          </div>
        </div>

        
        </div>
    </>
  );
};

export default PM25Tab;