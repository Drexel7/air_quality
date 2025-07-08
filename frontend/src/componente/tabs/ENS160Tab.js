import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { 
  interpretTVOC, 
  interpretECO2, 
  calculateTrend, 
  predictNextHour, 
  getSmartRecommendations,
  safeNumber,
  getAQILevel
} from '../../utils/functions';

const ENS160Tab = ({ chartData, latestReading }) => {

  const aqi = safeNumber(latestReading.aqi);
  const tvoc = safeNumber(latestReading.tvoc);
  const eco2 = safeNumber(latestReading.eco2);

  const safeAqi = aqi !== null ? aqi : '--';
  const safeTvoc = tvoc !== null ? tvoc : '--';
  const safeEco2 = eco2 !== null ? eco2 : '--';


  const aqiInfo = getAQILevel(latestReading.aqi);
  const tvocInfo = interpretTVOC(latestReading.tvoc);
  const eco2Info = interpretECO2(latestReading.eco2);
  
  
  const aqiTrend = calculateTrend(chartData, 'aqi');
  const tvocTrend = calculateTrend(chartData, 'tvoc');
  const eco2Trend = calculateTrend(chartData, 'eco2');
  

  const aqiPrediction = predictNextHour(chartData, 'aqi');
  const tvocPrediction = predictNextHour(chartData, 'tvoc');
  const eco2Prediction = predictNextHour(chartData, 'eco2');

  const recommendations = getSmartRecommendations(latestReading, tvocTrend);

  return (
    <>
      <h2 className="page-title">Senzor calitate aer ENS160</h2>
      

      <div className="cards-grid">
        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Indicele calității aerului</h3>
              <p className="card-description" style={{ color: aqiInfo.color }}>
                {aqiInfo.level} {aqiTrend.direction}
              </p>
            </div>
            <span className="card-icon">🌬️</span>
          </div>
          <div className="card-values">
            <span className="card-value" style={{ color: aqiInfo.color }}>{safeAqi}</span>
            <span className="card-unit">AQI</span>
          </div>
          <div style={{ 
            fontSize: '12px', 
            color: aqiTrend.color, 
            marginTop: '8px',
            display: 'flex',
            justifyContent: 'space-between'
          }}>
            <span>Trend: {aqiTrend.trend}</span>
            {aqiPrediction && (
              <span>Predicție: {aqiPrediction.predicted}</span>
            )}
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">TVOC</h3>
              <p className="card-description" style={{ color: tvocInfo.color }}>
                {tvocInfo.level} {tvocTrend.direction}
              </p>
            </div>
            <span className="card-icon">💨</span>
          </div>
          <div className="card-values">
            <span className="card-value" style={{ color: tvocInfo.color }}>{safeTvoc}</span>
            <span className="card-unit">ppb</span>
          </div>
          <div style={{ 
            fontSize: '12px', 
            color: tvocTrend.color, 
            marginTop: '8px',
            display: 'flex',
            justifyContent: 'space-between'
          }}>
            <span>Trend: {tvocTrend.change}%</span>
            {tvocPrediction && (
              <span>Predicție: {tvocPrediction.predicted} ppb</span>
            )}
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">eCO2</h3>
              <p className="card-description" style={{ color: eco2Info.color }}>
                {eco2Info.level} {eco2Trend.direction}
              </p>
            </div>
            <span className="card-icon">🏭</span>
          </div>
          <div className="card-values">
            <span className="card-value" style={{ color: eco2Info.color }}>{safeEco2}</span>
            <span className="card-unit">ppm</span>
          </div>
          <div style={{ 
            fontSize: '12px', 
            color: eco2Trend.color, 
            marginTop: '8px',
            display: 'flex',
            justifyContent: 'space-between'
          }}>
            <span>Trend: {eco2Trend.change}%</span>
            {eco2Prediction && (
              <span>Predicție: {eco2Prediction.predicted} ppm</span>
            )}
          </div>
        </div>
      </div>

      


      <div className="charts-grid-two">
        <div className="chart-container">
          <h3 className="chart-title">Tendința indicelui calității aerului (AQI)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData.slice(-50)}>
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
                formatter={(value, name) => [
                  `${value} ${name === 'aqi' ? 'AQI' : ''}`,
                  'Indicele Calității Aerului'
                ]}
              />
              <Area 
                type="monotone" 
                dataKey="aqi" 
                stroke="#10B981" 
                fill="#10B981" 
                fillOpacity={0.6}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container">
          <h3 className="chart-title">Niveluri TVOC și eCO2</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData.slice(-50)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis dataKey="time" stroke="#9CA3AF" />
              <YAxis yAxisId="tvoc" orientation="left" stroke="#8B5CF6" />
              <YAxis yAxisId="eco2" orientation="right" stroke="#10B981" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#374151', 
                  border: '1px solid #6B7280',
                  borderRadius: '8px',
                  color: '#E5E7EB'
                }} 
              />
              <Legend />
              <Line 
                yAxisId="tvoc" 
                type="monotone" 
                dataKey="tvoc" 
                stroke="#8B5CF6" 
                strokeWidth={2} 
                name="TVOC (ppb)"
                dot={false}
              />
              <Line 
                yAxisId="eco2" 
                type="monotone" 
                dataKey="eco2" 
                stroke="#10B981" 
                strokeWidth={2} 
                name="eCO2 (ppm)"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>


      <div className="charts-grid">
        <div className="chart-container">
          <h3 className="chart-title">Analiza completă ENS160 - Corelația parametrilor</h3>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData.slice(-50)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis dataKey="time" stroke="#9CA3AF" />
              <YAxis yAxisId="left" orientation="left" stroke="#10B981" />
              <YAxis yAxisId="right" orientation="right" stroke="#8B5CF6" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#374151', 
                  border: '1px solid #6B7280',
                  borderRadius: '8px',
                  color: '#E5E7EB'
                }}
                formatter={(value, name) => {
                  const units = {
                    aqi: 'AQI',
                    tvoc: 'ppb',
                    eco2: 'ppm'
                  };
                  return [`${value} ${units[name] || ''}`, name.toUpperCase()];
                }}
              />
              <Legend />
              <Area 
                yAxisId="left" 
                type="monotone" 
                dataKey="aqi" 
                fill="#10B981" 
                fillOpacity={0.3} 
                stroke="#10B981" 
                strokeWidth={3} 
                name="ICA (Indicele Calității Aerului)" 
              />
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="tvoc" 
                stroke="#8B5CF6" 
                strokeWidth={2} 
                name="TVOC (ppb)"
                dot={false}
              />
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="eco2" 
                stroke="#F59E0B" 
                strokeWidth={2} 
                name="eCO2 (ppm)"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
          

      <div className="alerts-container" style={{ marginBottom: '30px' }}>
        <h3 className="chart-title">Recomandări inteligente</h3>
        <div className="alerts-list">
          {recommendations.map((rec, index) => (
            <div key={index} className={`alert-item severity-${rec.type === 'urgent' ? 'high' : rec.type === 'warning' ? 'medium' : 'low'}`}>
              <div className="alert-header">
                <div>
                  <div className="alert-badges">
                    <span style={{ fontSize: '20px', marginRight: '8px' }}>{rec.icon}</span>
                    <span className="alert-type">{rec.type.toUpperCase()}</span>
                  </div>
                  <h4 className="alert-device">{rec.title}</h4>
                </div>
              </div>
              <p className="alert-message">{rec.description}</p>
              <div style={{ 
                marginTop: '12px', 
                padding: '8px', 
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderRadius: '6px',
                borderLeft: '3px solid #3B82F6'
              }}>
                <strong>Acțiune recomandată:</strong> {rec.action}
              </div>
            </div>
          ))}
        </div>
      </div>


          <div className="chart-explanation">
            <h4 className="explanation-title">Analiza ENS160</h4>
            <div className="explanation-content">
              <div className="explanation-section">
                <h5>📊 Interpretarea corelațiilor:</h5>
                <p>Graficul prezintă relația complexă dintre cei trei parametri. 
                <strong>Zona verde</strong> (ICA) este calculată pe baza concentrațiilor de TVOC și eCO2, 
                oferind o evaluare globală a calității aerului interior.</p>
              </div>
              
              <div className="explanation-section">
                <h5>🧪 Semnificații tehnice:</h5>
                <ul>
                  <li><strong>ICA 1-2:</strong> Aer curat, ideal pentru activități normale</li>
                  <li><strong>ICA 3:</strong> Aer moderat, recomandată ventilația ocazională</li>
                  <li><strong>ICA 4-5:</strong> Aer poluat, ventilație urgentă necesară</li>
                  <li><strong>TVOC &gt; 1000 ppb:</strong> Indicativ pentru surse active de poluare (vopsele, detergenți, parfumuri)</li>
                  <li><strong>eCO2 &gt; 1000 ppm:</strong> Aer viciat din cauza activității umane sau ventilația slabă</li>
                </ul>
              </div>
              
              <div className="explanation-section">
                <h5>🎯 Ghid de acțiune rapidă:</h5>
                <p><strong>Corelații periculoase:</strong> Când atât TVOC cât și eCO2 sunt ridicate simultan, 
                indică un mediu cu ventilație foarte slabă și surse multiple de poluare. 
                <strong>Acțiune imediată:</strong> Oprire surse de poluare + ventilație forțată.</p>
              </div>
              
              <div className="explanation-section">
                <h5>📈 Predicții și tendințe:</h5>
                <p>Sistemul analizează ultimele {chartData.length} citiri pentru a identifica tendințe. 
                {aqiPrediction && tvocPrediction && eco2Prediction && (
                  <>Predicțiile pentru următoarea oră: 
                  <strong> AQI: {aqiPrediction.predicted}</strong>, 
                  <strong> TVOC: {tvocPrediction.predicted} ppb</strong>, 
                  <strong> eCO2: {eco2Prediction.predicted} ppm</strong>.</>
                )}</p>
              </div>
            </div>
          </div>
        </div>
      </div>


      <div className="health-guidelines">
        <h3 className="chart-title">Ghid detaliat senzor ENS160</h3>
        <div className="guidelines-grid">
          <div className="guideline-item" style={{ backgroundColor: tvocInfo.color + '20', border: `1px solid ${tvocInfo.color}` }}>
            <div className="guideline-title" style={{ color: tvocInfo.color }}>
              Status TVOC: {tvocInfo.level}
            </div>
            <div className="guideline-description" style={{ color: '#E5E7EB' }}>
              <strong>Descriere:</strong> {tvocInfo.description}
              <br /><br />
              <strong>Recomandare:</strong> {tvocInfo.recommendation}
            </div>
          </div>
          
          <div className="guideline-item" style={{ backgroundColor: eco2Info.color + '20', border: `1px solid ${eco2Info.color}` }}>
            <div className="guideline-title" style={{ color: eco2Info.color }}>
              Status eCO2: {eco2Info.level}
            </div>
            <div className="guideline-description" style={{ color: '#E5E7EB' }}>
              <strong>Descriere:</strong> {eco2Info.description}
              <br /><br />
              <strong>Ventilație:</strong> {eco2Info.ventilation}
            </div>
          </div>
          
          <div className="guideline-item good">
            <div className="guideline-title good">Surse comune TVOC</div>
            <div className="guideline-description good">
              Vopsele, lacuri, detergenți, parfumuri, produse de curățare, 
              mobilier nou, materiale de construcție, aerosoli
            </div>
          </div>
          
          <div className="guideline-item moderate">
            <div className="guideline-title moderate">Îmbunătățirea calității aerului</div>
            <div className="guideline-description moderate">
              Ventilație regulată, plante purificatoare, evitarea produselor chimice, 
              utilizarea filtrelor de aer, controlul umidității
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ENS160Tab;