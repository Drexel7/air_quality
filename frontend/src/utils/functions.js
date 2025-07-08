
export const getApiBaseUrl = () => {
  if (process.env.NODE_ENV === 'development') {
    const hostname = window.location.hostname;
    
    if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
      return `http://${hostname}:3000`;
    }
  }
  
  return 'http://localhost:3000';
};

export const API_BASE_URL = getApiBaseUrl();


export const interpretTVOC = (tvoc) => {
  const numTvoc = parseFloat(tvoc) || 0;
  if (numTvoc <= 220) return { 
    level: 'Excelent', 
    color: '#10B981', 
    description: 'Aer foarte curat, fără poluanți volatili detectabili',
    recommendation: 'Menține condițiile actuale'
  };
  if (numTvoc <= 660) return { 
    level: 'Bun', 
    color: '#3B82F6', 
    description: 'Calitate bună, niveluri normale pentru interior',
    recommendation: 'Condițiile sunt acceptabile'
  };
  if (numTvoc <= 2200) return { 
    level: 'Moderat', 
    color: '#F59E0B', 
    description: 'Concentrație moderată, probabil surse de poluare',
    recommendation: 'Recomandată ventilația periodică'
  };
  if (numTvoc <= 5500) return { 
    level: 'Slab', 
    color: '#EF4444', 
    description: 'Concentrație ridicată, surse multiple de poluare',
    recommendation: 'Ventilație urgentă necesară'
  };
  return { 
    level: 'Foarte slab', 
    color: '#8B5CF6', 
    description: 'Niveluri periculoase pentru sănătate',
    recommendation: 'Evacuare imediată și investigarea surselor'
  };
};

export const interpretECO2 = (eco2) => {
  const numEco2 = parseFloat(eco2) || 0;
  if (numEco2 <= 400) return { 
    level: 'Aer exterior', 
    color: '#10B981',
    description: 'Echivalent cu aerul curat exterior',
    ventilation: 'Nu este necesară ventilația'
  };
  if (numEco2 <= 1000) return { 
    level: 'Bun', 
    color: '#3B82F6',
    description: 'Calitate bună pentru spații interioare',
    ventilation: 'Ventilație normală suficientă'
  };
  if (numEco2 <= 2000) return { 
    level: 'Acceptabil', 
    color: '#F59E0B',
    description: 'Început de acumulare de CO2',
    ventilation: 'Recomandată aerisirea periodică'
  };
  if (numEco2 <= 5000) return { 
    level: 'Slab', 
    color: '#EF4444',
    description: 'Aer viciat, ventilație insuficientă',
    ventilation: 'Aerisire urgentă necesară'
  };
  return { 
    level: 'Inacceptabil', 
    color: '#8B5CF6',
    description: 'Concentrație periculoasă de CO2',
    ventilation: 'Ventilație imediată obligatorie'
  };
};


export const calculateHealthImpact = (pm25, exposureHours) => {
  const pm25Value = parseFloat(pm25) || 0;
  const dailyExposure = pm25Value * exposureHours;
  
  if (dailyExposure <= 25) return { 
    risk: 'Scăzut', 
    color: '#10B981', 
    description: 'Risc minimal pentru sănătate' 
  };
  if (dailyExposure <= 50) return { 
    risk: 'Moderat', 
    color: '#F59E0B', 
    description: 'Atenție pentru persoanele sensibile' 
  };
  if (dailyExposure <= 100) return { 
    risk: 'Ridicat', 
    color: '#EF4444', 
    description: 'Risc pentru majoritatea populației' 
  };
  return { 
    risk: 'Foarte ridicat', 
    color: '#8B5CF6', 
    description: 'Periculos pentru toată lumea' 
  };
};

export const getPM25Level = (pm25) => {
  const numPm25 = parseFloat(pm25) || 0;
  if (numPm25 <= 12) return { level: 'Bună', color: '#10B981' };
  if (numPm25 <= 35) return { level: 'Moderată', color: '#F59E0B' };
  if (numPm25 <= 55) return { level: 'Nesănătoasă pentru sensibili', color: '#F97316' };
  if (numPm25 <= 150) return { level: 'Nesănătoasă', color: '#EF4444' };
  return { level: 'Periculoasă', color: '#8B5CF6' };
};

export const getPM10Level = (pm10) => {
  const numPm10 = parseFloat(pm10) || 0;
  if (numPm10 <= 20) return { level: 'Bună', color: '#10B981' };
  if (numPm10 <= 50) return { level: 'Moderată', color: '#F59E0B' };
  if (numPm10 <= 100) return { level: 'Nesănătoasă pentru sensibili', color: '#F97316' };
  if (numPm10 <= 200) return { level: 'Nesănătoasă', color: '#EF4444' };
  return { level: 'Foarte nesănătoasă', color: '#8B5CF6' };
};


export const getLocationAirQuality = (lat, lng, sensorData) => {
  const locationData = sensorData.filter(reading => 
    Math.abs(reading.latitude - lat) < 0.001 && 
    Math.abs(reading.longitude - lng) < 0.001
  );
  
  if (locationData.length === 0) return null;
  
  const avgAQI = locationData.reduce((sum, reading) => sum + (reading.aqi || 0), 0) / locationData.length;
  const avgPM25 = locationData.reduce((sum, reading) => sum + (reading.pm2_5_std || 0), 0) / locationData.length;
  
  return {
    averageAQI: avgAQI.toFixed(1),
    averagePM25: avgPM25.toFixed(1),
    samples: locationData.length
  };
};


export const calculateTrends = (data, parameter) => {
  if (data.length < 2) return { trend: 'insufficient_data', change: 0 };
  
  const recent = data.slice(-5).map(d => d[parameter] || 0);
  const older = data.slice(-10, -5).map(d => d[parameter] || 0);
  
  const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
  const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
  
  const change = ((recentAvg - olderAvg) / olderAvg) * 100;
  
  if (Math.abs(change) < 5) return { trend: 'stable', change: change.toFixed(1) };
  if (change > 0) return { trend: 'increasing', change: change.toFixed(1) };
  return { trend: 'decreasing', change: change.toFixed(1) };
};

export const predictAirQuality = (historicalData) => {
  if (historicalData.length < 5) return null;
  
  const recentAQI = historicalData.slice(-5).map(d => d.aqi || 0);
  const trend = (recentAQI[recentAQI.length - 1] - recentAQI[0]) / recentAQI.length;
  
  const nextHourPrediction = recentAQI[recentAQI.length - 1] + trend;
  
  return {
    predicted: Math.max(0, nextHourPrediction).toFixed(1),
    confidence: Math.min(100, Math.max(60, 100 - Math.abs(trend) * 10)).toFixed(0)
  };
};

export const compareWithStandards = (currentData) => {
  const standards = {
    WHO: { pm25: 5, pm10: 15 },
    EU: { pm25: 25, pm10: 40 },
    EPA: { pm25: 12, pm10: 50 }
  };
  
  const comparisons = {};
  
  Object.keys(standards).forEach(standard => {
    comparisons[standard] = {
      pm25: {
        status: currentData.pm25 <= standards[standard].pm25 ? 'compliant' : 'exceeded',
        ratio: (currentData.pm25 / standards[standard].pm25).toFixed(1)
      },
      pm10: {
        status: currentData.pm10 <= standards[standard].pm10 ? 'compliant' : 'exceeded',
        ratio: (currentData.pm10 / standards[standard].pm10).toFixed(1)
      }
    };
  });
  
  return comparisons;
};


export const generateSmartAlerts = (currentData, historicalData) => {
  const alerts = [];
  
  const tempTrend = calculateTrends(historicalData, 'temperature');
  if (tempTrend.trend === 'increasing' && parseFloat(tempTrend.change) > 10) {
    alerts.push({
      type: 'trend',
      severity: 'warning',
      message: `Temperatura crește rapid cu ${tempTrend.change}% în ultimele citiri`,
      parameter: 'temperature'
    });
  }
  
  if (currentData.tvoc > 1000 && currentData.eco2 > 1500) {
    alerts.push({
      type: 'correlation',
      severity: 'high',
      message: 'Niveluri ridicate simultane de TVOC și eCO2 - ventilație urgentă necesară',
      parameter: 'air_quality'
    });
  }
  
  return alerts;
};


export const safeNumber = (value) => {
  if (value === null || value === undefined) return null;
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return isNaN(num) ? null : num;
};

export const getAQILevel = (aqi) => {
  const numAqi = safeNumber(aqi) || 0;
  if (numAqi <= 1) return { level: 'Bună', color: '#10B981' };
  if (numAqi <= 2) return { level: 'Moderată', color: '#F59E0B' };
  if (numAqi <= 3) return { level: 'Nesănătoasă pentru sensibili', color: '#F97316' };
  if (numAqi <= 4) return { level: 'Nesănătoasă', color: '#EF4444' };
  return { level: 'Foarte nesănătoasă', color: '#8B5CF6' };
};

export const getTrend = (data, parameter) => {
  if (data.length < 6) return { direction: '➡️', color: '#9CA3AF' };
  
  const recent = data.slice(-3).map(d => safeNumber(d[parameter]) || 0);
  const older = data.slice(-6, -3).map(d => safeNumber(d[parameter]) || 0);
  
  const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
  const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
  
  if (recentAvg > olderAvg * 1.1) return { direction: '↗️', color: '#EF4444' };
  if (recentAvg < olderAvg * 0.9) return { direction: '↘️', color: '#10B981' };
  return { direction: '➡️', color: '#9CA3AF' };
};

export const calculateTrend = (data, parameter) => {
  if (data.length < 10) return { trend: 'insufficient_data', change: 0, direction: '➡️' };
  
  const recent = data.slice(-5).map(d => safeNumber(d[parameter]) || 0);
  const older = data.slice(-10, -5).map(d => safeNumber(d[parameter]) || 0);
  
  const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
  const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
  
  const change = olderAvg !== 0 ? ((recentAvg - olderAvg) / olderAvg) * 100 : 0;
  
  if (Math.abs(change) < 5) return { 
    trend: 'stabil', 
    change: change.toFixed(1), 
    direction: '➡️',
    color: '#9CA3AF'
  };
  if (change > 0) return { 
    trend: 'în creștere', 
    change: `+${change.toFixed(1)}`, 
    direction: '↗️',
    color: '#EF4444'
  };
  return { 
    trend: 'în scădere', 
    change: change.toFixed(1), 
    direction: '↘️',
    color: '#10B981'
  };
};

export const predictNextHour = (data, parameter) => {
  if (data.length < 5) return null;
  
  const recentValues = data.slice(-10).map(d => safeNumber(d[parameter]) || 0);
  const n = recentValues.length;
  
  const sumX = (n * (n + 1)) / 2;
  const sumY = recentValues.reduce((a, b) => a + b, 0);
  const sumXY = recentValues.reduce((sum, y, i) => sum + (i + 1) * y, 0);
  const sumX2 = (n * (n + 1) * (2 * n + 1)) / 6;
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  const prediction = slope * (n + 6) + intercept; 
  const confidence = Math.max(60, Math.min(95, 90 - Math.abs(slope) * 10));
  
  return {
    predicted: Math.max(0, prediction).toFixed(0),
    confidence: confidence.toFixed(0),
    trend: slope > 0 ? 'creștere' : slope < 0 ? 'scădere' : 'stabil'
  };
};


export const getSmartRecommendations = (latestReading, tvocTrend) => {
  const recommendations = [];
  
  if (safeNumber(latestReading.tvoc) > 1000 && safeNumber(latestReading.eco2) > 1500) {
    recommendations.push({
      type: 'urgent',
      icon: '🚨',
      title: 'Acțiune urgentă necesară',
      description: 'Niveluri ridicate simultane de TVOC și eCO2 detectate',
      action: 'Deschideți imediat ferestrele și activați ventilația'
    });
  }
  
  if (tvocTrend.trend === 'în creștere' && parseFloat(tvocTrend.change) > 20) {
    recommendations.push({
      type: 'warning',
      icon: '⚠️',
      title: 'Trend îngrijorător TVOC',
      description: `TVOC crește cu ${tvocTrend.change}% în ultimele citiri`,
      action: 'Identificați și eliminați sursele de poluare (aerosoli, produse chimice)'
    });
  }
  
  if (safeNumber(latestReading.eco2) > 2000) {
    recommendations.push({
      type: 'ventilation',
      icon: '💨',
      title: 'Ventilație necesară',
      description: 'Concentrația de CO2 echivalent este ridicată',
      action: 'Aerisiți spațiul pentru 10-15 minute'
    });
  }
  
  if (recommendations.length === 0) {
    recommendations.push({
      type: 'good',
      icon: '✅',
      title: 'Calitate optimă',
      description: 'Toți parametrii sunt în limite normale',
      action: 'Menține condițiile actuale'
    });
  }
  
  return recommendations;
};

export async function fetchAllData() {
  try {
    const sensorResponse = await fetch(`${API_BASE_URL}/api/latest`);
    const alertResponse = await fetch(`${API_BASE_URL}/api/alerts`);
    const devicesResponse = await fetch(`${API_BASE_URL}/api/devices`);

    const sensorData = await sensorResponse.json();
    const alerts = await alertResponse.json();
    const devices = await devicesResponse.json();

    return { sensorData, alerts, devices };
  } catch (error) {
    console.error('Eroare la fetchAllData:', error);
    return { sensorData: [], alerts: [], devices: [] };
  }
}


