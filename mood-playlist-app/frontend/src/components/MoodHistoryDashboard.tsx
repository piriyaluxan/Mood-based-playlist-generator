/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState, useEffect, useRef } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { History, TrendingUp, Clock, Music } from "lucide-react";
import io, { Socket } from "socket.io-client";

interface MoodEntry {
  timestamp: Date;
  mood: string;
  confidence: number;
  playlistGenerated: boolean;
}

const MoodHistoryDashboard: React.FC = () => {
  const [moodHistory, setMoodHistory] = useState<MoodEntry[]>([]);
  const [timeRange, setTimeRange] = useState("24h");
  const [isConnected, setIsConnected] = useState(false);
  const [sessionData, setSessionData] = useState<any>({});
  const [realtimeStats, setRealtimeStats] = useState({
    totalSessions: 0,
    avgConfidence: 0,
    playlistsGenerated: 0,
    mostCommon: "neutral",
  });

  const socketRef = useRef<Socket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    initializeBackendConnection();
    generateMockData(); // Initial mock data for display

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  const initializeBackendConnection = () => {
    try {
      // Create socket connection to Flask backend
      const newSocket = io("http://localhost:5000", {
        transports: ["websocket", "polling"],
        timeout: 5000,
      });

      socketRef.current = newSocket;

      // Connection events
      newSocket.on("connect", () => {
        console.log("✅ Connected to backend");
        setIsConnected(true);
        fetchInitialData();
      });

      newSocket.on("disconnect", () => {
        console.log("❌ Disconnected from backend");
        setIsConnected(false);

        // Auto-reconnect
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log("🔄 Attempting to reconnect...");
          initializeBackendConnection();
        }, 3000);
      });

      newSocket.on("connect_error", (error) => {
        console.error("❌ Connection error:", error);
        setIsConnected(false);
      });

      // Backend event handlers
      newSocket.on("status_update", handleStatusUpdate);
      newSocket.on("mood_changed", handleMoodChange);
      newSocket.on("music_started", handleMusicUpdate);
    } catch (error) {
      console.error("❌ Failed to initialize connection:", error);
      setIsConnected(false);
    }
  };

  const fetchInitialData = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/status");
      const data = await response.json();

      setSessionData(data.session_data || {});

      // Update realtime stats from backend
      if (data.session_data) {
        setRealtimeStats({
          totalSessions: data.session_data.total_detections || 0,
          avgConfidence: 85.3, // Calculate from backend data
          playlistsGenerated: data.session_data.playlists_generated || 0,
          mostCommon: data.current_mood || "neutral",
        });
      }

      console.log("📊 Initial data loaded from backend:", data);
    } catch (error) {
      console.error("❌ Failed to fetch initial data:", error);
    }
  };

  const handleStatusUpdate = (data: any) => {
    console.log("📊 Backend status update:", data);

    // Update realtime stats
    setRealtimeStats((prev) => ({
      ...prev,
      totalSessions: data.session_data?.total_detections || prev.totalSessions,
      playlistsGenerated:
        data.session_data?.playlists_generated || prev.playlistsGenerated,
      mostCommon: data.current_mood || prev.mostCommon,
    }));
  };

  const handleMoodChange = (data: any) => {
    console.log("😊 Backend mood change:", data);

    const newEntry: MoodEntry = {
      timestamp: new Date(data.timestamp || Date.now()),
      mood: data.new_mood,
      confidence: data.confidence,
      playlistGenerated: data.music_will_auto_switch || false,
    };

    setMoodHistory((prev) => [...prev, newEntry].slice(-100)); // Keep last 100 entries

    // Update stats
    setRealtimeStats((prev) => ({
      ...prev,
      totalSessions: prev.totalSessions + 1,
      mostCommon: data.new_mood,
      playlistsGenerated: data.music_will_auto_switch
        ? prev.playlistsGenerated + 1
        : prev.playlistsGenerated,
    }));
  };

  const handleMusicUpdate = (data: any) => {
    console.log("🎵 Backend music update:", data);

    if (data.emotion) {
      setRealtimeStats((prev) => ({
        ...prev,
        playlistsGenerated: prev.playlistsGenerated + 1,
      }));
    }
  };

  const generateMockData = () => {
    const moods = ["happy", "sad", "neutral", "angry", "sleepy"];
    const data: MoodEntry[] = [];

    for (let i = 0; i < 50; i++) {
      data.push({
        timestamp: new Date(Date.now() - i * 30 * 60 * 1000), // Every 30 minutes
        mood: moods[Math.floor(Math.random() * moods.length)],
        confidence: 70 + Math.random() * 30,
        playlistGenerated: Math.random() > 0.3,
      });
    }

    setMoodHistory(data.reverse());
  };

  const getMoodStats = () => {
    const moodCounts = moodHistory.reduce((acc, entry) => {
      acc[entry.mood] = (acc[entry.mood] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(moodCounts).map(([mood, count]) => ({
      mood,
      count,
      percentage: ((count / moodHistory.length) * 100).toFixed(1),
    }));
  };

  const getHourlyData = () => {
    const hourlyMoods = moodHistory.reduce((acc, entry) => {
      const hour = entry.timestamp.getHours();
      if (!acc[hour]) acc[hour] = { hour, moods: {} };
      acc[hour].moods[entry.mood] = (acc[hour].moods[entry.mood] || 0) + 1;
      return acc;
    }, {} as Record<number, any>);

    return Object.values(hourlyMoods);
  };

  const moodColors = {
    happy: "#F59E0B",
    sad: "#3B82F6",
    neutral: "#6B7280",
    angry: "#EF4444",
    sleepy: "#8B5CF6",
  };

  const pieData = getMoodStats().map((stat) => ({
    name: stat.mood,
    value: stat.count,
    color: moodColors[stat.mood as keyof typeof moodColors],
  }));

  return (
    <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-r from-purple-500 to-pink-500 w-12 h-12 rounded-2xl flex items-center justify-center">
            <History className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-white">
              Mood History Dashboard
            </h2>
            <p className="text-white/70">
              Track your emotional patterns over time
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Backend Connection Status */}
          {/* <div className={`flex items-center gap-2 px-3 py-1 rounded-lg ${isConnected ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></div>
            <span className="text-xs font-medium">
              {isConnected ? 'Backend Connected' : 'Backend Offline'}
            </span>
          </div> */}

          {/* <div className="flex gap-2">
            {["24h", "7d", "30d"].map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                  timeRange === range
                    ? "bg-purple-500 text-white"
                    : "bg-white/10 text-white/70 hover:bg-white/20"
                }`}
              >
                {range}
              </button>
            ))}
          </div> */}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <div className="bg-black/30 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-5 h-5 text-green-400" />
            <span className="text-white font-medium">Total Sessions</span>
          </div>
          <div className="text-3xl font-bold text-white">
            {isConnected ? realtimeStats.totalSessions : moodHistory.length}
          </div>
          <div className="text-green-400 text-sm">
            {isConnected ? "Live from backend" : "+12% from last week"}
          </div>
        </div>

        <div className="bg-black/30 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="w-5 h-5 text-blue-400" />
            <span className="text-white font-medium">Avg. Confidence</span>
          </div>
          <div className="text-3xl font-bold text-white">
            {isConnected
              ? realtimeStats.avgConfidence.toFixed(1)
              : (
                  moodHistory.reduce(
                    (sum, entry) => sum + entry.confidence,
                    0
                  ) / moodHistory.length || 0
                ).toFixed(1)}
            %
          </div>
          <div className="text-blue-400 text-sm">High accuracy</div>
        </div>

        <div className="bg-black/30 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <Music className="w-5 h-5 text-purple-400" />
            <span className="text-white font-medium">Playlists Generated</span>
          </div>
          <div className="text-3xl font-bold text-white">
            {isConnected
              ? realtimeStats.playlistsGenerated
              : moodHistory.filter((entry) => entry.playlistGenerated).length}
          </div>
          <div className="text-purple-400 text-sm">
            {isConnected
              ? "Backend tracking"
              : (
                  (moodHistory.filter((entry) => entry.playlistGenerated)
                    .length /
                    moodHistory.length) *
                  100
                ).toFixed(1)}
            % success rate
          </div>
        </div>

        <div className="bg-black/30 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <History className="w-5 h-5 text-orange-400" />
            <span className="text-white font-medium">Most Common</span>
          </div>
          <div className="text-3xl font-bold text-white capitalize">
            {isConnected
              ? realtimeStats.mostCommon
              : getMoodStats().sort((a, b) => b.count - a.count)[0]?.mood ||
                "N/A"}
          </div>
          <div className="text-orange-400 text-sm">
            {isConnected
              ? "Current from backend"
              : getMoodStats().sort((a, b) => b.count - a.count)[0]
                  ?.percentage || 0}
            % of time
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Mood Distribution Pie Chart */}
        <div className="bg-black/30 rounded-2xl p-6">
          <h3 className="text-xl font-semibold text-white mb-4">
            Mood Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(0,0,0,0.8)",
                    border: "none",
                    borderRadius: "12px",
                    color: "white",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-3 mt-4">
            {pieData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                ></div>
                <span className="text-white/80 text-sm capitalize">
                  {entry.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Hourly Mood Trends */}
        <div className="bg-black/30 rounded-2xl p-6">
          <h3 className="text-xl font-semibold text-white mb-4">
            Hourly Mood Trends
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={getHourlyData()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
                <XAxis
                  dataKey="hour"
                  stroke="#ffffff60"
                  tick={{ fill: "#ffffff60" }}
                />
                <YAxis stroke="#ffffff60" tick={{ fill: "#ffffff60" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(0,0,0,0.8)",
                    border: "none",
                    borderRadius: "12px",
                    color: "white",
                  }}
                />
                <Bar dataKey="moods.happy" stackId="a" fill="#F59E0B" />
                <Bar dataKey="moods.sad" stackId="a" fill="#3B82F6" />
                <Bar dataKey="moods.neutral" stackId="a" fill="#6B7280" />
                <Bar dataKey="moods.angry" stackId="a" fill="#EF4444" />
                <Bar dataKey="moods.sleepy" stackId="a" fill="#8B5CF6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Sessions */}
      <div className="mt-8 bg-black/30 rounded-2xl p-6">
        <h3 className="text-xl font-semibold text-white mb-4">
          Recent Sessions
        </h3>
        <div className="space-y-3 max-h-64 overflow-y-auto">
          {moodHistory
            .slice(-10)
            .reverse()
            .map((entry, index) => (
              <div
                key={index}
                className="flex items-center justify-between bg-white/5 rounded-xl p-3"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{
                      backgroundColor:
                        moodColors[entry.mood as keyof typeof moodColors],
                    }}
                  ></div>
                  <span className="text-white font-medium capitalize">
                    {entry.mood}
                  </span>
                  <span className="text-white/60 text-sm">
                    {entry.timestamp.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-white/70 text-sm">
                    {entry.confidence.toFixed(1)}%
                  </span>
                  {entry.playlistGenerated && (
                    <div className="bg-green-500/20 text-green-400 px-2 py-1 rounded-lg text-xs">
                      Playlist Generated
                    </div>
                  )}
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default MoodHistoryDashboard;
