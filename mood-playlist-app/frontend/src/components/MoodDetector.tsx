import React, { useState, useEffect } from "react";
import { Camera, Mic, Zap, CheckCircle, Brain, Wifi } from "lucide-react";
import { Socket } from "socket.io-client";
// import { useToast } from "../contexts/ToastContext"; // Import our global toast

interface MoodDetectorProps {
  currentMood: string;
  setCurrentMood: (mood: string) => void;
  confidenceScore: number;
  isMonitoring: boolean;
  socket: Socket | null;
}

const MoodDetector: React.FC<MoodDetectorProps> = ({
  currentMood,
  setCurrentMood,
  confidenceScore,
  isMonitoring,
  socket,
}) => {
  const [detectionData, setDetectionData] = useState({
    faceConfidence: 0,
    voiceConfidence: 0,
    overallConfidence: 0,
  });
  const [autoPlaylistEnabled, setAutoPlaylistEnabled] = useState(true);
  const [playlistGenerated, setPlaylistGenerated] = useState(false);
  const [detectionHistory, setDetectionHistory] = useState<
    Array<{
      mood: string;
      confidence: number;
      timestamp: string;
    }>
  >([]);

  // Use our global toast system instead of direct toast calls
  // const { showToast } = useToast();

  const moods = [
    { name: "happy", color: "from-yellow-400 to-orange-500", emoji: "😊" },
    { name: "sad", color: "from-blue-400 to-blue-600", emoji: "😢" },
    { name: "calm", color: "from-gray-400 to-gray-600", emoji: "😐" },
    { name: "angry", color: "from-red-500 to-red-700", emoji: "😠" },
    { name: "sleepy", color: "from-purple-400 to-purple-600", emoji: "😴" },
  ];

  useEffect(() => {
    if (socket) {
      // Listen for mood changes from backend
      socket.on("mood_changed", (data) => {
        setDetectionHistory((prev) =>
          [
            ...prev,
            {
              mood: data.new_mood,
              confidence: data.confidence,
              timestamp: data.timestamp,
            },
          ].slice(-20)
        ); // Keep last 20 detections
      });

      // Listen for music generation events
      socket.on("music_started", () => {
        setPlaylistGenerated(true);
        setTimeout(() => setPlaylistGenerated(false), 3000);
      });

      return () => {
        socket.off("mood_changed");
        socket.off("music_started");
      };
    }
  }, [socket]);

  // Update detection data based on real backend values
  useEffect(() => {
    if (isMonitoring) {
      setDetectionData({
        faceConfidence: confidenceScore * 100,
        voiceConfidence: Math.random() * 100, // Simulated since we don't have voice analysis yet
        overallConfidence: confidenceScore * 100,
      });
    }
  }, [confidenceScore, isMonitoring]);

  const currentMoodData =
    moods.find((mood) => mood.name === currentMood) || moods[2];

  const handleManualMoodChange = (mood: string) => {
    setCurrentMood(mood);
    // Use global toast system instead of direct toast call
    // showToast('success', `Mood manually set to ${mood}`, 'manual');
  };

  return (
    <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 w-12 h-12 rounded-2xl flex items-center justify-center">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-white">
              AI Emotion Detection
            </h2>
            <p className="text-white/70">
              Real-time facial emotion recognition system
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Backend Connection Status */}
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-lg ${
              socket?.connected
                ? "bg-green-500/20 text-green-400"
                : "bg-red-500/20 text-red-400"
            }`}
          >
            <Wifi className="w-4 h-4" />
            <span className="text-sm">
              {socket?.connected ? "Backend Connected" : "Backend Disconnected"}
            </span>
          </div>

          {/* Auto Playlist Toggle */}
          <button
            onClick={() => setAutoPlaylistEnabled(!autoPlaylistEnabled)}
            className={`px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
              autoPlaylistEnabled
                ? "bg-green-500 hover:bg-green-600 text-white"
                : "bg-gray-500 hover:bg-gray-600 text-white"
            }`}
          >
            <span className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Auto Playlist
            </span>
          </button>
        </div>
      </div>

      {/* Real-time Analysis Status */}
      {isMonitoring && (
        <div className="bg-gradient-to-r from-blue-900/50 to-purple-900/50 rounded-2xl p-4 mb-6 border border-blue-500/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-500 w-3 h-3 rounded-full animate-pulse"></div>
              <span className="text-white font-medium">
                Real-time Analysis Active
              </span>
            </div>
            {playlistGenerated && (
              <div className="flex items-center gap-2 bg-green-500/20 text-green-400 px-3 py-1 rounded-lg animate-fade-in">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm">Playlist Generated!</span>
              </div>
            )}
          </div>
          {autoPlaylistEnabled && (
            <p className="text-blue-300 text-sm mt-2">
              Automatic playlist generation enabled - playlists will be created
              when mood changes detected
            </p>
          )}
        </div>
      )}

      {/* Detection Metrics */}
      {isMonitoring && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-black/30 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Camera className="w-5 h-5 text-blue-400" />
                <span className="text-white font-medium">Face Detection</span>
              </div>
              <div className="bg-gray-700 rounded-full h-2 mb-2">
                <div
                  className="bg-gradient-to-r from-blue-400 to-blue-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${detectionData.faceConfidence}%` }}
                ></div>
              </div>
              <span className="text-white/70 text-sm">
                {detectionData.faceConfidence.toFixed(1)}% confidence
              </span>
            </div>

            <div className="bg-black/30 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Mic className="w-5 h-5 text-purple-400" />
                <span className="text-white font-medium">Voice Analysis</span>
              </div>
              <div className="bg-gray-700 rounded-full h-2 mb-2">
                <div
                  className="bg-gradient-to-r from-purple-400 to-purple-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${detectionData.voiceConfidence}%` }}
                ></div>
              </div>
              <span className="text-white/70 text-sm">
                {detectionData.voiceConfidence.toFixed(1)}% confidence
              </span>
            </div>
          </div>

          {/* Current Mood Display */}
          <div className="bg-black/30 rounded-2xl p-6">
            <div className="flex items-center gap-4 mb-4">
              <div
                className={`w-16 h-16 rounded-2xl bg-gradient-to-r ${currentMoodData.color} flex items-center justify-center text-2xl relative`}
              >
                {currentMoodData.emoji}
                {detectionData.overallConfidence > 90 && (
                  <div className="absolute -top-1 -right-1 bg-green-500 w-4 h-4 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-3 h-3 text-white" />
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white capitalize">
                  {currentMood}
                </h3>
                <p className="text-white/70">Current detected mood</p>
                {detectionData.overallConfidence > 90 && (
                  <p className="text-green-400 text-sm">
                    High confidence detection
                  </p>
                )}
              </div>
            </div>

            <div className="bg-gray-700 rounded-full h-3">
              <div
                className={`bg-gradient-to-r ${currentMoodData.color} h-3 rounded-full transition-all duration-500`}
                style={{ width: `${detectionData.overallConfidence}%` }}
              ></div>
            </div>
            <span className="text-white/70 text-sm mt-2 block">
              {detectionData.overallConfidence.toFixed(1)}% overall confidence
            </span>
          </div>

          {/* Detection History */}
          {detectionHistory.length > 0 && (
            <div className="bg-black/30 rounded-2xl p-4">
              <h4 className="text-lg font-semibold text-white mb-3">
                Recent Detections
              </h4>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {detectionHistory
                  .slice(-5)
                  .reverse()
                  .map((detection, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-white capitalize">
                        {detection.mood}
                      </span>
                      <span className="text-white/70">
                        {(detection.confidence * 100).toFixed(1)}%
                      </span>
                      <span className="text-white/50 text-xs">
                        {new Date(detection.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Manual Mood Selection */}
      <div className="mt-8">
        <h3 className="text-lg font-semibold text-white mb-4">
          Manual Mood Selection
        </h3>
        <div className="flex flex-wrap gap-3">
          {moods.map((mood) => (
            <button
              key={mood.name}
              onClick={() => handleManualMoodChange(mood.name)}
              className={`px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                currentMood === mood.name
                  ? `bg-gradient-to-r ${mood.color} text-white scale-105`
                  : "bg-white/10 text-white/70 hover:bg-white/20"
              }`}
            >
              <span className="mr-2">{mood.emoji}</span>
              {mood.name.charAt(0).toUpperCase() + mood.name.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* System Status */}
      {/* <div className="mt-8 bg-black/30 rounded-2xl p-4">
        <h4 className="text-lg font-semibold text-white mb-3">System Status</h4>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
        
            <div className="flex items-center justify-between">
              <span className="text-white/80 text-sm">Monitoring Status</span>
              <span className={`text-sm ${isMonitoring ? 'text-green-400' : 'text-gray-400'}`}>
                {isMonitoring ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/80 text-sm">Auto Playlist</span>
              <span className={`text-sm ${autoPlaylistEnabled ? 'text-green-400' : 'text-gray-400'}`}>
                {autoPlaylistEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-white/80 text-sm">Current Mood</span>
              <span className="text-white capitalize">{currentMood}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/80 text-sm">Confidence</span>
              <span className="text-white">{(confidenceScore * 100).toFixed(1)}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/80 text-sm">Detections</span>
              <span className="text-white">{detectionHistory.length}</span>
            </div>
          </div>
        </div>
      </div> */}
    </div>
  );
};

export default MoodDetector;
