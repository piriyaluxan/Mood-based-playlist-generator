/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState, useEffect } from "react";
import { AlertTriangle, X, Clock, Volume2, Eye, Bell } from "lucide-react";

interface Alert {
  id: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  timestamp: string;
}

interface AlertSystemProps {
  alerts: Alert[];
  setAlerts: React.Dispatch<React.SetStateAction<Alert[]>>;
}

const AlertSystem: React.FC<AlertSystemProps> = ({ alerts, setAlerts }) => {
  const [showAlerts, setShowAlerts] = useState(true);
  const [alertHistory, setAlertHistory] = useState<Alert[]>([]);

  useEffect(() => {
    setAlertHistory(prev => [...alerts, ...prev].slice(0, 50)); // Keep last 50
  }, [alerts]);

  const dismissAlert = (alertId: string) => {
    setAlerts(prev => prev.filter(alert => alert.id !== alertId));
  };

  const clearAllAlerts = () => {
    setAlerts([]);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'from-red-500 to-red-700';
      case 'medium': return 'from-yellow-500 to-orange-500';
      case 'low': return 'from-blue-500 to-blue-600';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'high': return <AlertTriangle className="w-5 h-5" />;
      case 'medium': return <Eye className="w-5 h-5" />;
      case 'low': return <Bell className="w-5 h-5" />;
      default: return <AlertTriangle className="w-5 h-5" />;
    }
  };

  const drowsinessAlerts = alerts.filter(alert => alert.severity === 'high');

  if (drowsinessAlerts.length === 0) return null;

  return (
    <>
      {/* ALERTS AT TOP-RIGHT */}
      {showAlerts && drowsinessAlerts.length > 0 && (
        <div className="fixed top-6 right-6 z-50 space-y-3 max-w-md">
          {drowsinessAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`bg-gradient-to-r ${getSeverityColor(alert.severity)} rounded-2xl p-4 shadow-2xl border border-white/20 animate-slide-in-right`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="text-white">
                    {getSeverityIcon(alert.severity)}
                  </div>
                  <div>
                    <h4 className="text-white font-semibold text-sm">
                      DROWSINESS ALERT
                    </h4>
                    <p className="text-white/90 text-sm mt-1">
                      {alert.message}
                    </p>
                    <div className="flex items-center gap-2 mt-2 text-white/70 text-xs">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(alert.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => dismissAlert(alert.id)}
                  className="text-white/80 hover:text-white transition-colors ml-2"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-3 pt-3 border-t border-white/20">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-white/80" />
                  <span className="text-white/80 text-xs">Audio alert activated</span>
                </div>
              </div>
            </div>
          ))}

          {drowsinessAlerts.length > 1 && (
            <div className="bg-black/80 backdrop-blur-sm rounded-xl p-3 border border-white/20">
              <div className="flex items-center justify-between">
                <span className="text-white/80 text-sm">
                  {drowsinessAlerts.length} drowsiness alerts
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowAlerts(false)}
                    className="text-white/70 hover:text-white text-xs px-2 py-1 rounded transition-colors"
                  >
                    Hide
                  </button>
                  <button
                    onClick={clearAllAlerts}
                    className="text-white/70 hover:text-white text-xs px-2 py-1 rounded transition-colors"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MINIMIZED ALERT ICON (Top Right) */}
      {!showAlerts && drowsinessAlerts.length > 0 && (
        <div className="fixed top-6 right-6 z-50">
          <button
            onClick={() => setShowAlerts(true)}
            className={`bg-gradient-to-r ${getSeverityColor(drowsinessAlerts[0].severity)} rounded-full p-3 shadow-2xl border border-white/20 animate-pulse`}
          >
            <div className="relative">
              <AlertTriangle className="w-6 h-6 text-white" />
              <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {drowsinessAlerts.length}
              </div>
            </div>
          </button>
        </div>
      )}
    </>
  );
};

export default AlertSystem;
