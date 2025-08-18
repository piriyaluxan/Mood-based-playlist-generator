import React, { useState, useEffect, useRef, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { Car, Brain, Activity, Music, Camera, History } from "lucide-react";

// Removed: ToastProvider and useToast
// Removed: Sonner

// Components
import MoodDetector from "./components/MoodDetector";
import DrivingMode from "./components/DrivingMode";
import MoodHistoryDashboard from "./components/MoodHistoryDashboard";
import OfflinePlaylistManager from "./components/OfflinePlaylistManager";
import LiveVideoFeed from "./components/LiveVideoFeed";
import MusicController from "./components/MusicController";

interface StatusUpdate {
  current_mood: string;
  confidence_score: number;
  drowsiness_score: number;
  drowsiness_detected: boolean;
  music_playing: boolean;
  is_monitoring: boolean;
  timestamp: string;
}

interface Alert {
  id: string;
  message: string;
  severity: "low" | "medium" | "high";
  timestamp: string;
}

const AppContent: React.FC = () => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentMood, setCurrentMood] = useState("neutral");
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [confidenceScore, setConfidenceScore] = useState(0);
  const [drowsinessScore, setDrowsinessScore] = useState(0);
  const [drowsinessDetected, setDrowsinessDetected] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [activeTab, setActiveTab] = useState("detector");
  const [videoFrame, setVideoFrame] = useState<string | null>(null);
  const [sessionData, setSessionData] = useState({
    total_detections: 0,
    mood_changes: [],
    drowsiness_alerts: 0,
    playlists_generated: 0,
  });

  const socketRef = useRef<Socket | null>(null);
  const mountedRef = useRef(false);

  const handleConnect = useCallback(() => {
    console.log("🔌 Socket connected");
    setIsConnected(true);
  }, []);

  const handleDisconnect = useCallback(() => {
    console.log("🔌 Socket disconnected");
    setIsConnected(false);
  }, []);

  const handleStatusUpdate = useCallback((data: StatusUpdate) => {
    setCurrentMood(data.current_mood);
    setConfidenceScore(data.confidence_score);
    setDrowsinessScore(data.drowsiness_score);
    setDrowsinessDetected(data.drowsiness_detected);
    setMusicPlaying(data.music_playing);
    setIsMonitoring(data.is_monitoring);
  }, []);

  const handleVideoFrame = useCallback(
    (data: { frame: string; timestamp: string }) => {
      setVideoFrame(data.frame);
    },
    []
  );

  const handleDrowsinessAlert = useCallback(
    (data: {
      message: string;
      severity: string;
      timestamp: string;
      alert_id?: string;
    }) => {
      console.log("🚨 Drowsiness alert received:", data.message);
      const alert: Alert = {
        id: data.alert_id || `drowsy_${Date.now()}`,
        message: data.message,
        severity: data.severity as "low" | "medium" | "high",
        timestamp: data.timestamp,
      };
      setAlerts((prev) => [alert, ...prev.slice(0, 9)]);
    },
    []
  );

  const handleMoodChanged = useCallback(
    (data: {
      previous_mood: string;
      new_mood: string;
      confidence: number;
      timestamp: string;
    }) => {
      console.log(
        "🎭 Mood change received:",
        `${data.previous_mood} → ${data.new_mood}`
      );
    },
    []
  );

  const handleMusicStarted = useCallback(
    (data: { emotion: string; file: string; timestamp: string }) => {
      console.log("🎵 Music started:", data.emotion);
    },
    []
  );

  const handleMusicStopped = useCallback((data: { timestamp: string }) => {
    console.log("🎵 Music stopped");
  }, []);

  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;

    if (socketRef.current) {
      socketRef.current.removeAllListeners();
      socketRef.current.disconnect();
    }

    const newSocket = io("http://localhost:5000", {
      forceNew: true,
      transports: ["websocket"],
      timeout: 5000,
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on("connect", handleConnect);
    newSocket.on("disconnect", handleDisconnect);
    newSocket.on("status_update", handleStatusUpdate);
    newSocket.on("video_frame", handleVideoFrame);
    newSocket.on("drowsiness_alert", handleDrowsinessAlert);
    newSocket.on("mood_changed", handleMoodChanged);
    newSocket.on("music_started", handleMusicStarted);
    newSocket.on("music_stopped", handleMusicStopped);

    return () => {
      if (socketRef.current) {
        socketRef.current.off("connect", handleConnect);
        socketRef.current.off("disconnect", handleDisconnect);
        socketRef.current.off("status_update", handleStatusUpdate);
        socketRef.current.off("video_frame", handleVideoFrame);
        socketRef.current.off("drowsiness_alert", handleDrowsinessAlert);
        socketRef.current.off("mood_changed", handleMoodChanged);
        socketRef.current.off("music_started", handleMusicStarted);
        socketRef.current.off("music_stopped", handleMusicStopped);
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      mountedRef.current = false;
    };
  }, [
    handleConnect,
    handleDisconnect,
    handleStatusUpdate,
    handleVideoFrame,
    handleDrowsinessAlert,
    handleMoodChanged,
    handleMusicStarted,
    handleMusicStopped,
  ]);

  const startMonitoring = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/start_monitoring",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }
      );
      const data = await response.json();
      if (data.status === "success") {
        setIsMonitoring(true);
      }
    } catch (error) {
      console.error("Error starting monitoring:", error);
    }
  };

  const stopMonitoring = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/stop_monitoring",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }
      );
      const data = await response.json();
      if (data.status === "success") {
        setIsMonitoring(false);
        setVideoFrame(null);
        setSessionData(data.session_data);
      }
    } catch (error) {
      console.error("Error stopping monitoring:", error);
    }
  };

  const setMoodManually = async (mood: string) => {
    try {
      const response = await fetch("http://localhost:5000/api/set_mood", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood }),
      });
      const data = await response.json();
      if (data.status === "success") {
        setCurrentMood(mood);
      }
    } catch (error) {
      console.error("Error setting mood:", error);
    }
  };

  const tabs = [
    { id: "detector", label: "Emotion Detection", icon: Brain },
    { id: "live", label: "Live Feed", icon: Camera },
    { id: "music", label: "Music Control", icon: Music },
    { id: "driving", label: "Driving Mode", icon: Car },
    { id: "history", label: "History", icon: History },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 text-white">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-md border-b border-white/20 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 w-12 h-12 rounded-2xl flex items-center justify-center">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">MoodSyncX</h1>
                <p className="text-white/70 text-sm">
                  AI-powered drowsiness detection & emotion analysis
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div
                className={`flex items-center gap-2 px-3 py-1 rounded-lg ${
                  isConnected
                    ? "bg-green-500/20 text-green-400"
                    : "bg-red-500/20 text-red-400"
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    isConnected ? "bg-green-400" : "bg-red-400"
                  } animate-pulse`}
                ></div>
                <span className="text-sm">
                  {isConnected ? "Connected" : "Disconnected"}
                </span>
              </div>

              <button
                onClick={isMonitoring ? stopMonitoring : startMonitoring}
                disabled={!isConnected}
                className={`px-6 py-2 rounded-xl font-semibold transition-all duration-300 ${
                  isMonitoring
                    ? "bg-red-500 hover:bg-red-600 text-white"
                    : "bg-green-500 hover:bg-green-600 text-white disabled:bg-gray-500 disabled:cursor-not-allowed"
                }`}
              >
                {isMonitoring ? "Stop Monitoring" : "Start Monitoring"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
            <div className="text-2xl font-bold text-white capitalize">
              {currentMood}
            </div>
            <div className="text-white/70 text-sm">Current Mood</div>
            <div className="text-xs text-white/50">
              {(confidenceScore * 100).toFixed(1)}% confidence
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
            <div
              className={`text-2xl font-bold ${
                drowsinessScore > 50 ? "text-red-400" : "text-green-400"
              }`}
            >
              {drowsinessScore.toFixed(1)}%
            </div>
            <div className="text-white/70 text-sm">Drowsiness</div>
            <div className="text-xs text-white/50">
              {drowsinessDetected ? "Alert Active" : "Normal"}
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
            <div
              className={`text-2xl font-bold ${
                musicPlaying ? "text-purple-400" : "text-gray-400"
              }`}
            >
              {musicPlaying ? "ON" : "OFF"}
            </div>
            <div className="text-white/70 text-sm">Music</div>
            <div className="text-xs text-white/50">
              {musicPlaying ? "Playing" : "Stopped"}
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
            <div className="text-2xl font-bold text-blue-400">
              {sessionData.total_detections}
            </div>
            <div className="text-white/70 text-sm">Detections</div>
            <div className="text-xs text-white/50">This session</div>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
            <div className="text-2xl font-bold text-orange-400">
              {alerts.length}
            </div>
            <div className="text-white/70 text-sm">Alerts</div>
            <div className="text-xs text-white/50">Active</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                activeTab === tab.id
                  ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white"
                  : "bg-white/10 text-white/70 hover:bg-white/20"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-8">
          {activeTab === "detector" && (
            <MoodDetector
              currentMood={currentMood}
              setCurrentMood={setMoodManually}
              confidenceScore={confidenceScore}
              isMonitoring={isMonitoring}
              socket={socket}
            />
          )}
          {activeTab === "live" && (
            <LiveVideoFeed
              videoFrame={videoFrame}
              isMonitoring={isMonitoring}
              drowsinessScore={drowsinessScore}
              currentMood={currentMood}
              confidenceScore={confidenceScore}
            />
          )}
          {activeTab === "music" && (
            <MusicController
              currentMood={currentMood}
              musicPlaying={musicPlaying}
              socket={socket}
            />
          )}
          {activeTab === "driving" && (
            <DrivingMode
              currentMood={currentMood}
              setCurrentMood={setMoodManually}
              drowsinessScore={drowsinessScore}
              isMonitoring={isMonitoring}
              alerts={alerts}
            />
          )}
          {activeTab === "history" && (
            <MoodHistoryDashboard
              sessionData={sessionData}
              moodChanges={sessionData.mood_changes}
            />
          )}
          {activeTab === "offline" && <OfflinePlaylistManager />}
        </div>

        {/* AlertSystem Removed */}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return <AppContent />;
};

export default App;
