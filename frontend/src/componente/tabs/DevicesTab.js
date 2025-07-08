import React from 'react';

const DevicesTab = ({ devices }) => {
  return (
    <>
      <h2 className="page-title">Dispozitive conectate</h2>
      
      <div className="devices-container">
        {devices.length === 0 ? (
          <div className="no-devices">
            <div className="no-devices-icon">📱</div>
            <h3 className="no-devices-title">Nu s-au găsit dispozitive</h3>
            <p className="no-devices-text">Nu există dispozitive conectate la sistem în acest moment.</p>
          </div>
        ) : (
          <div className="devices-table-container">
            <table className="devices-table">
              <thead>
                <tr>
                  <th>ID Dispozitiv</th>
                  <th>Locație</th>
                  <th>Stare GPS</th>
                  <th>Temperatură</th>
                  <th>PM2.5</th>
                  <th>PM10</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device, index) => (
                  <tr key={device.device_id || index}>
                    <td>
                      <div className="device-id">{device.device_id}</div>
                      <div className="device-id-sub">ID: {index + 1}</div>
                    </td>
                    <td>
                      <div className="device-location">
                        {device.location || 'Locație necunoscută'}
                      </div>
                    </td>
                    <td>
                      <div className={`device-gps ${device.gps_valid ? 'active' : 'inactive'}`}>
                        <span>{device.gps_valid ? '🟢' : '🔴'}</span>
                        <span className="device-gps-text">
                          {device.gps_valid ? 'Activ' : 'Inactiv'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="device-value temperature">
                        {device.temperature_c !== null && device.temperature_c !== undefined 
                          ? `${Number(device.temperature_c).toFixed(1)}°C` 
                          : '--'}
                      </span>
                    </td>
                    <td>
                      <span className="device-value pm25">
                        {device.pm2_5_std !== null && device.pm2_5_std !== undefined 
                          ? `${Number(device.pm2_5_std)} μg/m³` 
                          : '--'}
                      </span>
                    </td>
                    <td>
                      <span className="device-value pm10">
                        {device.pm10_std !== null && device.pm10_std !== undefined 
                          ? `${Number(device.pm10_std)} μg/m³` 
                          : '--'}
                      </span>
                    </td>
                    <td>
                      <div className="device-status">
                        <span>🟢</span>
                        <span>Online</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};

export default DevicesTab;