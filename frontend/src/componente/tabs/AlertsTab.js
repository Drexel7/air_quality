import React from 'react';

const AlertsTab = ({ alerts }) => {
  return (
    <>
      <h2 className="page-title">Alerte sistem</h2>
      
      <div className="alerts-container">
        {alerts.length === 0 ? (
          <div className="no-alerts">
            <div className="no-alerts-icon">✅</div>
            <h3 className="no-alerts-title">Totul în regulă!</h3>
            <p className="no-alerts-text">Nu există alerte active în acest moment. Toate sistemele funcționează normal.</p>
          </div>
        ) : (
          <div className="alerts-list">
            {alerts.map((alert) => (
              <div key={alert.id} className={`alert-item severity-${alert.severity}`}>
                <div className="alert-header">
                  <div>
                    <div className="alert-badges">
                      <span className={`alert-badge severity-${alert.severity}`}>
                        {alert.severity}
                      </span>
                      <span className="alert-type">{alert.alert_type}</span>
                    </div>
                    <h4 className="alert-device">Dispozitiv: {alert.device_id}</h4>
                    <p className="alert-timestamp">
                      {new Date(alert.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                
                <p className="alert-message">{alert.message}</p>
                
                <div className="alert-values">
                  <span className="alert-threshold">
                    Prag: {alert.threshold_value}
                  </span>
                  <span className={`alert-actual severity-${alert.severity}`}>
                    Actual: {alert.actual_value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default AlertsTab;