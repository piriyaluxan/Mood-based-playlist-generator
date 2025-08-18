/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState, useEffect } from "react";
import {
  Car,
  Shield,
  AlertTriangle,
  Eye,
  Volume2,
  Navigation,
  Clock,
  Activity,
} from "lucide-react";

interface Alert {
  id: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  timestamp: string;
}

interface DrivingModeProps {
  currentMood: string;
  setCurrentMood: (mood: string) => void;
  drowsinessScore: number;
  isMonitoring: boolean;
  alerts: Alert[];
}

const DrivingMode: React.FC<DrivingModeProps> = ({
  currentMood,
  setCurrentMood,
  drowsinessScore,
  isMonitoring,
  alerts,
}) => {
  const [drivingData, setDrivingData] = useState({
    speed: 0,
    alertness: 100,
    safetyScore: 95,
    emotionalStability: 85,
    tripDuration: 0,
    distanceTraveled: 0,
  });

  const [tripStartTime, setTripStartTime] = useState<Date | null>(null);
  const [alertLevel, setAlertLevel] = useState("safe");

  useEffect(() => {
    if (isMonitoring) {
      if (!tripStartTime) {
        setTripStartTime(new Date());
      }

      const interval = setInterval(() => {
        setDrivingData((prev) => ({
          ...prev,
          speed: 45 + Math.random() * 30,
          alertness: Math.max(30, 100 - drowsinessScore),
          safetyScore: Math.max(
            50,
            Math.min(100, prev.safetyScore + (Math.random() - 0.5) * 5)
          ),
          emotionalStability: Math.max(
            40,
            Math.min(100, prev.emotionalStability + (Math.random() - 0.5) * 8)
          ),
          tripDuration: tripStartTime ? Math.floor((Date.now() - tripStartTime.getTime()) / 1000) : 0,
          distanceTraveled: prev.distanceTraveled + (Math.random() * 0.5),
        }));

        // Set alert level based on current conditions
        if (drowsinessScore > 70 || currentMood === "angry") {
          setAlertLevel("critical");
        } else if (drowsinessScore > 50 || currentMood === "sleepy") {
          setAlertLevel("warning");
        } else {
          setAlertLevel("safe");
        }
      }, 2000);

      return () => clearInterval(interval);
    } else {
      setTripStartTime(null);
      setDrivingData(prev => ({
        ...prev,
        tripDuration: 0,
        distanceTraveled: 0,
      }));
    }
  }, [isMonitoring, drowsinessScore, currentMood, tripStartTime]);

  const getDrivingRecommendation = () => {
    switch (currentMood) {
      case "angry":
        return {
          title: "Anger Management - Calming Protocol Active",
          description:
            "Playing soothing music and suggesting breathing exercises to reduce road rage",
          color: "from-red-500 to-orange-500",
          playlist: "Calm Drive Mix",
          tracks: [
            "Weightless - Marconi Union",
            "Clair de Lune - Debussy",
            "River - Joni Mitchell",
          ],
          safety_tip: "Consider pulling over safely if anger persists. Deep breathing recommended.",
        };
      case "sleepy":
        return {
          title: "Drowsiness Alert - Energy Boost Active",
          description:
            "Playing energizing music and suggesting break stops to combat fatigue",
          color: "from-yellow-500 to-red-500",
          playlist: "Alert Drive Mix",
          tracks: [
            "Thunder - Imagine Dragons",
            "Pump It - Black Eyed Peas",
            "Eye of the Tiger - Survivor",
          ],
          safety_tip: "Find a safe place to stop and rest. Caffeine may help temporarily.",
        };
      case "sad":
        return {
          title: "Mood Enhancement - Uplifting Music",
          description:
            "Gentle, positive music to improve mood while maintaining focus",
          color: "from-blue-500 to-purple-500",
          playlist: "Mood Lift Drive",
          tracks: [
            "Here Comes the Sun - Beatles",
            "Good Vibrations - Beach Boys",
            "Walking on Sunshine - Katrina",
          ],
          safety_tip: "Stay focused on driving. Consider talking to someone after your trip.",
        };
      default:
        return {
          title: "Optimal Driving Conditions",
          description: "Maintaining balanced music selection for safe driving",
          color: "from-green-500 to-teal-500",
          playlist: "Safe Drive Mix",
          tracks: [
            "Hotel California - Eagles",
            "Sweet Child O' Mine - GNR",
            "Bohemian Rhapsody - Queen",
          ],
          safety_tip: "All systems normal. Enjoy your drive safely!",
        };
    }
  };

  const getAlertLevelColor = () => {
    switch (alertLevel) {
      case "critical": return "from-red-600 to-red-800";
      case "warning": return "from-yellow-500 to-orange-600";
      case "safe": return "from-green-500 to-teal-600";
      default: return "from-gray-500 to-gray-600";
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const recommendation = getDrivingRecommendation();

  return (
    <div className="space-y-8">
      {/* Driving Mode Header */}
      <div className="bg-gradient-to-r from-blue-900/50 to-purple-900/50 backdrop-blur-md rounded-3xl p-8 border border-white/20">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 w-16 h-16 rounded-2xl flex items-center justify-center">
              <Car className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white">Smart Driving Mode</h1>
              <p className="text-white/70">
                AI-powered safety and mood management for drivers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className={`px-4 py-2 rounded-xl font-medium bg-gradient-to-r ${getAlertLevelColor()}`}>
              <span className="text-white capitalize">{alertLevel} Mode</span>
            </div>
            <div className={`px-4 py-2 rounded-xl font-medium ${
              isMonitoring ? 'bg-green-500 text-white' : 'bg-gray-500 text-white'
            }`}>
              {isMonitoring ? 'Monitoring Active' : 'Monitoring Inactive'}
            </div>
          </div>
        </div>

        {isMonitoring && (
          <div className="grid md:grid-cols-4 gap-6">
            <div className="bg-black/30 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Navigation className="w-5 h-5 text-blue-400" />
                <span className="text-white font-medium">Speed</span>
              </div>
              <div className="text-2xl font-bold text-white">
                {drivingData.speed.toFixed(0)} mph
              </div>
              <div className="text-white/60 text-sm">Current speed</div>
            </div>

            <div className="bg-black/30 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Eye className="w-5 h-5 text-green-400" />
                <span className="text-white font-medium">Alertness</span>
              </div>
              <div className={`text-2xl font-bold ${
                drivingData.alertness > 70 ? 'text-green-400' : 
                drivingData.alertness > 50 ? 'text-yellow-400' : 'text-red-400'
              }`}>
                {drivingData.alertness.toFixed(0)}%
              </div>
              <div className="text-white/60 text-sm">Driver alertness</div>
            </div>

            <div className="bg-black/30 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-5 h-5 text-purple-400" />
                <span className="text-white font-medium">Safety Score</span>
              </div>
              <div className="text-2xl font-bold text-white">
                {drivingData.safetyScore.toFixed(0)}%
              </div>
              <div className="text-white/60 text-sm">Overall safety</div>
            </div>

            <div className="bg-black/30 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Volume2 className="w-5 h-5 text-orange-400" />
                <span className="text-white font-medium">Emotional State</span>
              </div>
              <div className="text-2xl font-bold text-white capitalize">
                {currentMood}
              </div>
              <div className="text-white/60 text-sm">Current mood</div>
            </div>
          </div>
        )}
      </div>

      {/* Trip Information */}
      {isMonitoring && (
        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/20">
          <h3 className="text-xl font-bold text-white mb-4">Current Trip</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-black/30 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-5 h-5 text-blue-400" />
                <span className="text-white font-medium">Trip Duration</span>
              </div>
              <div className="text-xl font-bold text-white">
                {formatTime(drivingData.tripDuration)}
              </div>
            </div>
            <div className="bg-black/30 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Navigation className="w-5 h-5 text-green-400" />
                <span className="text-white font-medium">Distance</span>
              </div>
              <div className="text-xl font-bold text-white">
                {drivingData.distanceTraveled.toFixed(1)} mi
              </div>
            </div>
            <div className="bg-black/30 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-5 h-5 text-purple-400" />
                <span className="text-white font-medium">Alerts</span>
              </div>
              <div className="text-xl font-bold text-white">
                {alerts.length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Music Recommendation */}
      <div
        className={`bg-gradient-to-r ${recommendation.color} rounded-3xl p-8 relative overflow-hidden`}
      >
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h3 className="text-3xl font-bold text-white mb-2">
                {recommendation.title}
              </h3>
              <p className="text-white/90 text-lg mb-2">
                {recommendation.description}
              </p>
              <div className="bg-white/20 backdrop-blur-sm rounded-lg px-3 py-1 inline-block">
                <span className="text-white/90 text-sm font-medium">
                  💡 {recommendation.safety_tip}
                </span>
              </div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-4">
              <Volume2 className="w-8 h-8 text-white" />
            </div>
          </div>

          <div className="bg-black/30 backdrop-blur-sm rounded-2xl p-6">
            <h4 className="text-xl font-semibold text-white mb-4">
              Now Playing: {recommendation.playlist}
            </h4>
            <div className="space-y-3">
              {recommendation.tracks.map((track, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 text-white/90"
                >
                  <div className="w-2 h-2 bg-white/60 rounded-full"></div>
                  <span>{track}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Safety Features */}
      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20">
          <h3 className="text-2xl font-bold text-white mb-6">
            Active Safety Features
          </h3>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${isMonitoring ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`}></div>
              <span className="text-white/90">
                Continuous emotion monitoring
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${isMonitoring ? 'bg-blue-400 animate-pulse' : 'bg-gray-500'}`}></div>
              <span className="text-white/90">
                Real-time music adaptation
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${drowsinessScore > 30 ? 'bg-red-400 animate-pulse' : 'bg-green-400'}`}></div>
              <span className="text-white/90">
                Drowsiness detection alerts
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${currentMood === 'angry' ? 'bg-orange-400 animate-pulse' : 'bg-green-400'}`}></div>
              <span className="text-white/90">Stress level management</span>
            </div>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20">
          <h3 className="text-2xl font-bold text-white mb-6">
            Recent Alerts
          </h3>
          <div className="space-y-3 max-h-48 overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="text-center text-white/60">
                <Shield className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No recent alerts - all systems normal</p>
              </div>
            ) : (
              alerts.slice(0, 5).map((alert) => (
                <div
                  key={alert.id}
                  className={`bg-gradient-to-r ${
                    alert.severity === 'high' ? 'from-red-500/20 to-red-600/20' :
                    alert.severity === 'medium' ? 'from-yellow-500/20 to-orange-500/20' :
                    'from-blue-500/20 to-blue-600/20'
                  } rounded-lg p-3 border ${
                    alert.severity === 'high' ? 'border-red-500/30' :
                    alert.severity === 'medium' ? 'border-yellow-500/30' :
                    'border-blue-500/30'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className={`w-4 h-4 mt-0.5 ${
                      alert.severity === 'high' ? 'text-red-400' :
                      alert.severity === 'medium' ? 'text-yellow-400' :
                      'text-blue-400'
                    }`} />
                    <div className="flex-1">
                      <p className="text-white text-sm">{alert.message}</p>
                      <p className="text-white/60 text-xs mt-1">
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DrivingMode;