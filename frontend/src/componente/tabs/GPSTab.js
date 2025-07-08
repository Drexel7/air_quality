import React, { useRef, useState, useEffect } from 'react';
import { initializeMap, updateMarkerPosition, mapControlActions } from '../../utils/mapUtils';
import { safeNumber } from '../../utils/functions';

const GPSTab = ({ latestReading, sensorData }) => {
  const mapRef = useRef(null);
  const [map, setMap] = useState(null);
  const [marker, setMarker] = useState(null);
  const [infoWindow, setInfoWindow] = useState(null);
  const [isMapLoading, setIsMapLoading] = useState(false);
  const [lastValidGPS, setLastValidGPS] = useState(null);

  // functie pentru convertirea coordonatelor din decimal in DMS (Degrees Minutes Seconds)
  const convertToDMS = (decimal, isLatitude) => {
    const degrees = Math.floor(Math.abs(decimal));
    const minutes = Math.floor((Math.abs(decimal) - degrees) * 60);
    const seconds = ((Math.abs(decimal) - degrees) * 60 - minutes) * 60;
    
    let direction;
    if (isLatitude) {
      direction = decimal >= 0 ? 'N' : 'S';
    } else {
      direction = decimal >= 0 ? 'E' : 'W';
    }
    
    return `${degrees}°${minutes.toString().padStart(2, '0')}'${seconds.toFixed(1).padStart(4, '0')}"${direction}`;
  };

  // functie pentru obtinerea ultimei pozitii GPS valide din baza de date
  const fetchLastValidGPS = async () => {
    try {
      const response = await fetch('http://192.168.60.69:3000/api/test-gps');
      const result = await response.json();
      
      if (result.success && result.gps_valid_found && result.gps_valid_data) {
        const gpsRecord = result.gps_valid_data;
        const gpsData = {
          latitude: parseFloat(gpsRecord.latitude),
          longitude: parseFloat(gpsRecord.longitude),
          altitude: parseFloat(gpsRecord.altitude) || 0,
          satellites: parseInt(gpsRecord.satellites) || 0,
          timestamp: gpsRecord.server_timestamp,
          location: gpsRecord.location || 'Locatie GPS'
        };
        
        setLastValidGPS(gpsData);
        return;
      }
      
      if (result.success && result.all_gps_data && result.all_gps_data.length > 0) {
        const firstGps = result.all_gps_data[0];
        const gpsData = {
          latitude: parseFloat(firstGps.latitude),
          longitude: parseFloat(firstGps.longitude),
          altitude: parseFloat(firstGps.altitude) || 0,
          satellites: parseInt(firstGps.satellites) || 0,
          timestamp: firstGps.server_timestamp,
          location: firstGps.location || 'Locatie GPS'
        };
        
        setLastValidGPS(gpsData);
        return;
      }
      
      setLastValidGPS({
        latitude: 47.1585,
        longitude: 27.6014,
        altitude: 0,
        satellites: 0,
        timestamp: null,
        location: 'Pozitie estimata - Iasi'
      });
      
    } catch (error) {
      setLastValidGPS({
        latitude: 47.1585,
        longitude: 27.6014,
        altitude: 0,
        satellites: 0,
        timestamp: null,
        location: 'Pozitie estimata - Iasi'
      });
    }
  };

  // incarca ultima pozitie GPS la mount si cand se schimba datele
  useEffect(() => {
    fetchLastValidGPS();
  }, [sensorData]);

  // foloseste ultimele coordonate GPS valide sau cele curente
  const gpsData = lastValidGPS || {
    latitude: 47.1585,
    longitude: 27.6014,
    altitude: 0,
    satellites: 0,
    timestamp: null,
    location: 'Pozitie estimata - Iasi'
  };

  const latitude = gpsData.latitude;
  const longitude = gpsData.longitude;
  const altitude = gpsData.altitude;
  const satellites = gpsData.satellites;
  
  // determina statusul GPS pe baza citirii curente (mereu afiseaza statusul real)
  const currentGPSValid = latestReading && latestReading.gps_valid === true;
  const gpsStatus = currentGPSValid ? 'Activ' : 'Inactiv';
  
  // determina daca se afiseaza ultima pozitie valida
  const showingLastValid = lastValidGPS && lastValidGPS.timestamp && !currentGPSValid;

  const getLatestSensorData = () => {
    if (!sensorData || sensorData.length === 0) return null;
    
    const latest = sensorData[0];
    const tempC = safeNumber(latest.temperature_c);
    const humidity = safeNumber(latest.humidity);
    const pm25 = safeNumber(latest.pm2_5_std);
    const pm10 = safeNumber(latest.pm10_std);
    
    return {
      aqi: latest.aqi || '--',
      temperature: tempC !== null ? tempC.toFixed(1) : '--',
      humidity: humidity !== null ? humidity.toFixed(0) : '--',
      pm25: pm25 !== null ? pm25 : '--',
      pm10: pm10 !== null ? pm10 : '--',
      timestamp: latest.server_timestamp || new Date().toISOString()
    };
  };

  // initialize map when component mounts
  useEffect(() => {
    const setupMap = async () => {
      if (!map && mapRef.current && latitude && longitude) {
        setIsMapLoading(true);
        try {
          const { map: newMap, marker: newMarker, infoWindow: newInfoWindow } = await initializeMap(
            mapRef,
            latitude,
            longitude,
            getLatestSensorData
          );
          
          setMap(newMap);
          setMarker(newMarker);
          setInfoWindow(newInfoWindow);
        } catch (error) {
          console.error('Failed to initialize map:', error);
        } finally {
          setIsMapLoading(false);
        }
      }
    };

    const timer = setTimeout(setupMap, 500);
    return () => clearTimeout(timer);
  }, [latitude, longitude, lastValidGPS]);

  // update marker position when GPS coordinates change
  useEffect(() => {
    if (map && marker && latitude && longitude) {
      updateMarkerPosition(marker, map, latitude, longitude);
    }
  }, [map, marker, latitude, longitude, lastValidGPS]);

  return (
    <>
      <h2 className="page-title">Urmărire GPS</h2>
      
      <div className="location-header">
        <div className="location-icon">📍</div>
        <div className="location-info">
          <h3>Urmărirea locației</h3>
          <p>Funcționalitatea GPS integrată prin NEO8M, urmărește locația dispozitivului și afișează datele colectate de la senzori, in mapa interactiva, obtinuta prin API Google Maps.</p>
          {showingLastValid && (
            <div className="gps-notice">
              <span className="notice-icon">ℹ️</span>
              <span>
                Se afișează ultima poziție GPS validă din {new Date(lastValidGPS.timestamp).toLocaleString('ro-RO')}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="cards-grid">
        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Stare GPS</h3>
              <p className="card-description">Status conexiune</p>
            </div>
            <span className="card-icon">🛰️</span>
          </div>
          <div className="card-values">
            <span className={`card-value ${gpsStatus === 'Activ' ? 'text-good' : 'text-error'}`}>
              {gpsStatus}
            </span>
            {showingLastValid && (
              <span className="card-subtitle">
                Status curent - Ultima poziție validă: {new Date(lastValidGPS.timestamp).toLocaleDateString('ro-RO')}
              </span>
            )}
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Latitudine</h3>
              <p className="card-description">Poziție Nord/Sud</p>
            </div>
            <span className="card-icon">🌐</span>
          </div>
          <div className="card-values">
            <span className={`card-value ${showingLastValid ? 'text-warning' : 'text-primary'}`}>
              {latitude !== null ? latitude.toFixed(6) : '--'}
            </span>
            <span className="card-unit">°N</span>
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Longitudine</h3>
              <p className="card-description">Poziție Est/Vest</p>
            </div>
            <span className="card-icon">🌍</span>
          </div>
          <div className="card-values">
            <span className={`card-value ${showingLastValid ? 'text-warning' : 'text-primary'}`}>
              {longitude !== null ? longitude.toFixed(6) : '--'}
            </span>
            <span className="card-unit">°E</span>
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Altitudine</h3>
              <p className="card-description">Înălțime față de nivelul mării</p>
            </div>
            <span className="card-icon">⛰️</span>
          </div>
          <div className="card-values">
            <span className={`card-value ${showingLastValid ? 'text-warning' : 'text-primary'}`}>
              {altitude !== null ? altitude : '--'}
            </span>
            <span className="card-unit">m</span>
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Sateliți</h3>
              <p className="card-description">Sateliți conectați</p>
            </div>
            <span className="card-icon">🛰️</span>
          </div>
          <div className="card-values">
            <span className={`card-value ${showingLastValid ? 'text-warning' : 'text-primary'}`}>
              {satellites !== null ? satellites : '--'}
            </span>
            <span className="card-unit">sat</span>
          </div>
        </div>

        <div className="sensor-card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Locația dispozitivului</h3>
              <p className="card-description">Situl de monitorizare curent</p>
            </div>
            <span className="card-icon">📍</span>
          </div>
          <div className="card-values">
            <span className="card-value text-primary">
              {gpsData.location}
            </span>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-container map-container">
          <h3 className="chart-title">
            Hartă locație 
          </h3>
          {isMapLoading && (
            <div className="map-loading">
              <div className="loading-spinner">🌍</div>
              <p>Se încarcă harta...</p>
            </div>
          )}
          <div 
            ref={mapRef} 
            className="map-wrapper"
            style={{ 
              display: isMapLoading ? 'none' : 'block'
            }}
          />
        </div>
      </div>

      <div className="map-controls">
        <button 
          className="control-button"
          onClick={() => mapControlActions.centerOnDevice(map, latitude, longitude)}
        >
          📍 Centrează pe dispozitiv
        </button>
        <button 
          className="control-button"
          onClick={() => mapControlActions.resetZoom(map)}
        >
          🔍 Resetează zoom
        </button>
        <button 
          className="control-button"
          onClick={() => mapControlActions.setSatelliteView(map)}
        >
          🛰️ Vedere satelit
        </button>
        <button 
          className="control-button"
          onClick={() => mapControlActions.setRoadView(map)}
        >
          🗺️ Vedere drumuri
        </button>
      </div>
    </>
  );
};

export default GPSTab;