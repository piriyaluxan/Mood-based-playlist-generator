import React, { useState, useEffect, useRef } from "react";
import { Camera, Eye, AlertTriangle, Activity, Zap } from "lucide-react";

interface LiveVideoFeedProps {
  videoFrame: string | null;
  isMonitoring: boolean;
  drowsinessScore: number;
  currentMood: string;
  confidenceScore: number;
}

const LiveVideoFeed: React.FC<LiveVideoFeedProps> = ({
  videoFrame,
  isMonitoring,
  drowsinessScore,
  currentMood,
  confidenceScore
}) => {
  const [frameRate, setFrameRate] = useState(0);
  const frameCountRef = useRef(0);
  const lastFrameTimeRef = useRef(Date.now());

  // Frame rate calculation using useRef to avoid state update loop
  useEffect(() => {
    if (videoFrame) {
      frameCountRef.current += 1;
      const now = Date.now();
      const diff = now - lastFrameTimeRef.current;

      if (diff >= 1000) {
        setFrameRate(Math.round(frameCountRef.current / (diff / 1000)));
        frameCountRef.current = 0;
        lastFrameTimeRef.current = now;
      }
    }
  }, [videoFrame]);

  const getMoodColor = (mood: string) => {
    const colors = {
      happy: "from-yellow-400 to-orange-500",
      sad: "from-blue-400 to-blue-600",
      neutral: "from-gray-400 to-gray-600",
      angry: "from-red-500 to-red-700",
      sleepy: "from-purple-400 to-purple-600",
    };
    return colors[mood as keyof typeof colors] || colors.neutral;
  };

  const getDrowsinessLevel = () => {
    if (drowsinessScore >= 70) return { level: "Critical", color: "text-red-400", bgColor: "bg-red-500/20" };
    if (drowsinessScore >= 50) return { level: "High", color: "text-orange-400", bgColor: "bg-orange-500/20" };
    if (drowsinessScore >= 30) return { level: "Medium", color: "text-yellow-400", bgColor: "bg-yellow-500/20" };
    return { level: "Low", color: "text-green-400", bgColor: "bg-green-500/20" };
  };

  const drowsinessLevel = getDrowsinessLevel();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/20">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 w-12 h-12 rounded-2xl flex items-center justify-center">
              <Camera className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Live Video Feed</h2>
              <p className="text-white/70">Real-time driver monitoring with AI analysis</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${isMonitoring ? 'bg-red-500 animate-pulse' : 'bg-gray-500'}`}></div>
              <span className="text-white text-sm">{isMonitoring ? 'LIVE' : 'OFFLINE'}</span>
            </div>
            <div className="text-white/70 text-sm">
              {frameRate} FPS
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Video Display */}
        <div className="lg:col-span-2">
          <div className="bg-black/50 rounded-3xl overflow-hidden relative">
            {videoFrame && isMonitoring ? (
              <div className="relative">
                <img
                  src={`data:image/jpeg;base64,${videoFrame}`}
                  alt="Live video feed"
                  className="w-full h-auto min-h-[500px] max-h-[700px] object-cover"
                />


              </div>
            ) : (
              <div className="aspect-video min-h-[500px] flex items-center justify-center">
                <div className="text-center text-white/50">
                  <Camera className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg mb-2">
                    {isMonitoring ? "Initializing camera..." : "Camera feed inactive"}
                  </p>
                  <p className="text-sm">
                    {isMonitoring ? "Please wait for video stream" : "Start monitoring to begin video feed"}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Analysis Panel */}
        <div className="space-y-4">
          {/* Mood */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
            <h3 className="text-lg font-semibold text-white mb-3">Current Analysis</h3>
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white/80 text-sm">Emotion</span>
                <span className={`text-sm font-medium capitalize ${confidenceScore > 0.7 ? 'text-green-400' : 'text-yellow-400'}`}>
                  {currentMood}
                </span>
              </div>
              <div className="bg-gray-700 rounded-full h-2">
                <div
                  className={`bg-gradient-to-r ${getMoodColor(currentMood)} h-2 rounded-full transition-all duration-500`}
                  style={{ width: `${confidenceScore * 100}%` }}
                ></div>
              </div>
              <div className="text-xs text-white/60 mt-1">Confidence: {(confidenceScore * 100).toFixed(1)}%</div>
            </div>

            {/* Drowsiness */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white/80 text-sm">Drowsiness</span>
                <span className={`text-sm font-medium ${drowsinessLevel.color}`}>{drowsinessLevel.level}</span>
              </div>
              <div className="bg-gray-700 rounded-full h-2">
                <div
                  className={`${drowsinessScore > 50 ? 'bg-red-500' : 'bg-green-500'} h-2 rounded-full transition-all duration-500`}
                  style={{ width: `${drowsinessScore}%` }}
                ></div>
              </div>
              <div className="text-xs text-white/60 mt-1">Score: {drowsinessScore.toFixed(1)}%</div>
            </div>
          </div>

          {/* Features */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
            <h3 className="text-lg font-semibold text-white mb-3">Detection Features</h3>
            <div className="space-y-3 text-white/80 text-sm">
              <div className="flex items-center gap-2"><Eye className="w-4 h-4 text-blue-400" /> Eye tracking & blink detection</div>
              <div className="flex items-center gap-2"><Activity className="w-4 h-4 text-purple-400" /> Facial expression analysis</div>
              <div className="flex items-center gap-2"><Zap className="w-4 h-4 text-green-400" /> Real-time processing</div>
              <div className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-orange-400" /> Instant alert system</div>
            </div>
          </div>

          {/* Performance */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
            <h3 className="text-lg font-semibold text-white mb-3">Performance</h3>
            <div className="grid grid-cols-2 gap-4 text-center text-white">
              <div><div className="text-xl font-bold">{frameRate}</div><div className="text-xs text-white/60">FPS</div></div>
              <div><div className="text-xl font-bold">{isMonitoring ? '< 100' : '0'}</div><div className="text-xs text-white/60">ms latency</div></div>
              <div><div className="text-xl font-bold">{isMonitoring ? '✓' : '✗'}</div><div className="text-xs text-white/60">Active</div></div>
              <div><div className="text-xl font-bold">{confidenceScore > 0.7 ? '✓' : '~'}</div><div className="text-xs text-white/60">Accuracy</div></div>
            </div>
          </div>
        </div>
      </div>

      {/* Info Section */}
      {/* <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
        <h3 className="text-lg font-semibold text-white mb-4">System Information</h3>
        <div className="grid md:grid-cols-3 gap-6 text-white/70 text-sm">
          <div>
            <h4 className="font-medium text-white mb-2">Detection Algorithms</h4>
            <ul><li>• Haar Cascade Face Detection</li><li>• Eye Aspect Ratio (EAR) Analysis</li><li>• Facial Landmark Recognition</li><li>• Smile Detection</li></ul>
          </div>
          <div>
            <h4 className="font-medium text-white mb-2">Processing Pipeline</h4>
            <ul><li>• Real-time frame capture</li><li>• Preprocessing & enhancement</li><li>• Feature extraction</li><li>• Classification & analysis</li></ul>
          </div>
          <div>
            <h4 className="font-medium text-white mb-2">Alert System</h4>
            <ul><li>• Drowsiness threshold monitoring</li><li>• Audio alert generation</li><li>• Visual warning overlay</li><li>• WebSocket notifications</li></ul>
          </div>
        </div>
      </div> */}
    </div>
  );
};

export default LiveVideoFeed;