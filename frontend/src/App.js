import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import './Login.css';


import { AuthProvider, useAuth, AuthGuard } from './auth/useAuth';
import LoginForm from './componente/LoginForm';

import { API_BASE_URL, safeNumber } from './utils/functions';

import OverviewTab from './componente/tabs/OverviewTab';
import EnvironmentalTab from './componente/tabs/EnvironmentalTab';
import ENS160Tab from './componente/tabs/ENS160Tab';
import PM25Tab from './componente/tabs/PM25Tab';
import GPSTab from './componente/tabs/GPSTab';
import AlertsTab from './componente/tabs/AlertsTab';
import DevicesTab from './componente/tabs/DevicesTab';

console.log('API Base URL:', API_BASE_URL);


function AppContent() {
  const { user, logout, authenticatedFetch, isAuthenticated } = useAuth();
  
 
  const [sensorData, setSensorData] = useState([]);
  const [devices, setDevices] = useState([]);
  const [pm25Data, setPm25Data] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);


const fetchData = useCallback(async () => {
  if (!isAuthenticated) return;

  try {
    setIsLoading(true);
    setError(null);
    
    console.log('Fetching authenticated data from:', `${API_BASE_URL}/api/latest`);
    
    const [dataResponse, devicesResponse, pm25Response, alertsResponse] = await Promise.all([
      authenticatedFetch(`${API_BASE_URL}/api/latest`),
      authenticatedFetch(`${API_BASE_URL}/api/devices`),
      authenticatedFetch(`${API_BASE_URL}/api/pm25?hours=24`),
      authenticatedFetch(`${API_BASE_URL}/api/alerts?resolved=false`)
    ]);
    
    const data = await dataResponse.json();
    const devicesData = await devicesResponse.json();
    const pm25DataResult = await pm25Response.json();
    const alertsData = await alertsResponse.json();
    
    setSensorData(data.data || []);
    setDevices(devicesData.devices || []);
    setPm25Data(pm25DataResult.pm25_data || []);
    setAlerts(alertsData.alerts || []);
    
    setIsConnected(true);
    setLastUpdate(new Date());
  } catch (error) {
    console.error('Error fetching data:', error);
    setError(error.message);
    setIsConnected(false);
    

    if (error.message.includes('Session expired')) {
      return; 
    }
  } finally {
    setIsLoading(false);
  }
}, [isAuthenticated, authenticatedFetch]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
      const interval = setInterval(fetchData, 30000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, fetchData]);


  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
    
    if (!sidebarOpen) {
      document.body.classList.add('menu-open');
    } else {
      document.body.classList.remove('menu-open');
    }
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
    document.body.classList.remove('menu-open');
  };

  useEffect(() => {
    const handleEscapeKey = (event) => {
      if (event.key === 'Escape' && sidebarOpen) {
        closeSidebar();
      }
    };

    if (sidebarOpen) {
      document.addEventListener('keydown', handleEscapeKey);
    }

    return () => {
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [sidebarOpen]);

  useEffect(() => {
    return () => {
      document.body.classList.remove('menu-open');
    };
  }, []);

  const handleLogout = async () => {
    if (window.confirm('Ești sigur că vrei să te deconectezi?')) {
      await logout();
    }
  };


  const latestReading = sensorData[0] || {};

//ultimele 20 de date
  const chartData = sensorData.slice(-20).reverse().map((reading) => {
    const timestamp = reading.server_timestamp ? new Date(reading.server_timestamp) : new Date();
    return {
      time: timestamp.toLocaleTimeString(),
      temperature: safeNumber(reading.temperature_c) || 0,
      humidity: safeNumber(reading.humidity) || 0,
      aqi: safeNumber(reading.aqi) || 0,
      tvoc: safeNumber(reading.tvoc) || 0,
      eco2: safeNumber(reading.eco2) || 0,
      pm25: safeNumber(reading.pm2_5_std) || 0,
      pm10: safeNumber(reading.pm10_std) || 0,
    };
  });


  const pm25ChartData = (sensorData.length > 0 ? sensorData : pm25Data).slice(-20).reverse().map((reading) => {
    const timestamp = reading.server_timestamp ? new Date(reading.server_timestamp) : new Date();
    return {
      time: timestamp.toLocaleTimeString(),
      pm1: safeNumber(reading.pm1_0_std) || 0,
      pm25: safeNumber(reading.pm2_5_std) || 0,
      pm10: safeNumber(reading.pm10_std) || 0,
      particles_0_3um: safeNumber(reading.particles_0_3um) || 0,
      particles_2_5um: safeNumber(reading.particles_2_5um) || 0,
      particles_10um: safeNumber(reading.particles_10um) || 0,
    };
  });

  // ========================== NAVIGATION ITEMS ========================== 
const navItems = [
  { id: 'overview', label: 'Tablou de bord', icon: '📊' },
  { id: 'environmental', label: 'Mediu ambiant', icon: '🌡️' },
  { id: 'ens160', label: 'Calitate aer ENS160', icon: '🌬️' },
  { id: 'pm25', label: 'Analiză PM2.5', icon: '🌫️' },
  { id: 'gps', label: 'Urmărire GPS', icon: '📍' },
  // arata alerte si devices doar pt admin
  ...(user?.role === 'admin' ? [
    { id: 'alerts', label: 'Alerte', icon: '🚨', badge: alerts.length },
    { id: 'devices', label: 'Dispozitive', icon: '📱' },
  ] : []),
];

  if (error && !isConnected && isAuthenticated) {
    return (
      <div className="error-container">
        <div className="error-content">
          <h2 className="error-title">🔴 Eroare de conexiune</h2>
          <p className="error-message">
            Nu se poate conecta la serverul backend.<br/>
            Asigură-te că backend-ul rulează pe portul 3000.
          </p>
          <p className="error-details">
            Eroare: {error}
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button onClick={fetchData} className="error-button">
              🔄 Reîncearcă conexiunea
            </button>
            <button onClick={handleLogout} className="logout-button">
              🚪 Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  const renderTabContent = () => {
    const tabProps = {
      sensorData,
      chartData,
      pm25ChartData,
      latestReading,
      alerts,
      devices
    };

    switch (activeTab) {
      case 'overview':
        return <OverviewTab {...tabProps} />;
      case 'environmental':
        return <EnvironmentalTab chartData={chartData} latestReading={latestReading} />;
      case 'ens160':
        return <ENS160Tab chartData={chartData} latestReading={latestReading} />;
      case 'pm25':
        return <PM25Tab pm25ChartData={pm25ChartData} latestReading={latestReading} />;
      case 'gps':
        return <GPSTab latestReading={latestReading} sensorData={sensorData} />;
      case 'alerts':
        return <AlertsTab alerts={alerts} />;
      case 'devices':
        return <DevicesTab devices={devices} />;
      default:
        return (
          <div>
            <h2 className="page-title">Pagina nu a fost găsită</h2>
            <p>Pagina solicitată nu a putut fi găsită.</p>
          </div>
        );
    }
  };


  return (
    <div className="app-container">
      <button 
        className="mobile-menu-button"
        onClick={toggleSidebar}
        aria-label="Comută meniul de navigare"
        aria-expanded={sidebarOpen}
      >
        <span className="hamburger-icon">
          {sidebarOpen ? '✕' : '☰'}
        </span>
      </button>

      <div 
        className={`mobile-overlay ${sidebarOpen ? 'show' : ''}`} 
        onClick={closeSidebar}
        aria-hidden="true"
      />

      <div className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h1 className="sidebar-title">
             IoT Air Quality - Licenta 
          </h1>
          <p className="sidebar-subtitle">
            Monitorizare mediu în timp real
          </p>
        </div>

        <div className="sidebar-status">
          <div className="user-info">
            <span className="user-info-icon">👤</span>
            <span>Conectat ca: <strong>{user?.username}</strong></span>
          </div>
          
          <div className={`status-indicator ${isConnected ? 'status-connected' : 'status-disconnected'}`}>
            {isConnected ? '🟢 Conectat' : '🔴 Deconectat'}
          </div>
          
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={fetchData}
              disabled={isLoading}
              className="refresh-button"
              style={{ flex: 1 }}
            >
              {isLoading ? '⟳ Se încarcă...' : '↻ Refresh'}
            </button>
            
            <button
              onClick={handleLogout}
              className="logout-button"
              title="Logout"
            >
              🚪
            </button>
          </div>
        </div>

        <nav>
          <div className="nav-section">
            Navigare
          </div>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                closeSidebar(); 
              }}
              className={`nav-button ${activeTab === item.id ? 'active' : ''}`}
              aria-current={activeTab === item.id ? 'page' : undefined}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
              {item.badge && item.badge > 0 && (
                <span className="nav-badge" aria-label={`${item.badge} alerte`}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="system-status">
          <div className="system-status-title">Starea sistemului</div>
          <div className="system-status-content">
            <div>Ultima actualizare: {lastUpdate ? lastUpdate.toLocaleTimeString() : 'Niciodată'}</div>
            <div>Puncte de date: {sensorData.length}</div>
            <div>Dispozitive active: {devices.length}</div>
            <div>Alerte active: {alerts.length}</div>
          </div>
        </div>
      </div>

      <div className="main-content">
        {renderTabContent()}
      </div>

      {isLoading && (
        <div className="loading-overlay">
          <div className="loading-content">
            <div className="loading-spinner">⟳</div>
            <div className="loading-text">Se încarcă datele...</div>
          </div>
        </div>
      )}
    </div>
  );
}


function App() {
  return (
    <AuthProvider>
      <AuthGuard fallback={<LoginForm />}>
        <AppContent />
      </AuthGuard>
    </AuthProvider>
  );
}

export default App;