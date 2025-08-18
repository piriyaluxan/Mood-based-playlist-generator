import React, { useState } from "react";
import { useApp } from "../contexts/AppContext";
import {
  Play,
  Camera,
  Mic,
  Car,
  Shield,
  Music,
  Brain,
  Heart,
  Zap,
  History,
  Download,
  LogOut,
} from "lucide-react";
import MoodDetector from "../components/MoodDetector";
import PlaylistRecommendations from "../components/PlaylistRecommendations";
import DrivingMode from "../components/DrivingMode";
import MoodHistoryDashboard from "../components/MoodHistoryDashboard";
import OfflinePlaylistManager from "../components/OfflinePlaylistManager";

const Index = () => {
  const [currentMood, setCurrentMood] = useState("neutral");
  const [isDrivingMode, setIsDrivingMode] = useState(false);
  const [activeView, setActiveView] = useState("main"); // main, history, offline
  const { supabase, setSession } = useApp();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

  const renderMainContent = () => {
    switch (activeView) {
      case "history":
        return <MoodHistoryDashboard />;
      case "offline":
        return <OfflinePlaylistManager />;
      default:
        return isDrivingMode ? (
          <DrivingMode
            currentMood={currentMood}
            setCurrentMood={setCurrentMood}
          />
        ) : (
          <div className="grid lg:grid-cols-2 gap-12">
            <MoodDetector
              currentMood={currentMood}
              setCurrentMood={setCurrentMood}
            />
            <PlaylistRecommendations currentMood={currentMood} />
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Logout Button */}
      <div className="absolute top-6 right-6 z-50">
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl shadow border border-white/20 transition-all"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
      </div>
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-3xl"></div>
        <div className="relative container mx-auto px-6 py-20">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-2 mb-6 border border-white/20">
              <Brain className="w-5 h-5 text-blue-400" />
              <span className="text-white/90 text-sm font-medium">
                AI-Powered Emotion Recognition
              </span>
            </div>

            <h1 className="text-6xl md:text-7xl font-bold bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent mb-6 leading-tight">
              Mood-Based
              <br />
              <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Playlist Generator
              </span>
            </h1>

            <p className="text-xl text-white/70 max-w-3xl mx-auto mb-8 leading-relaxed">
              Revolutionary AI system that analyzes your facial expressions,
              voice tone, and contextual data to curate personalized music
              playlists that match your real-time emotional state.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
              <button
                onClick={() => setActiveView("main")}
                className={`group px-8 py-4 rounded-2xl font-semibold text-lg transition-all duration-300 transform hover:scale-105 ${
                  activeView === "main"
                    ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-2xl shadow-purple-500/25"
                    : "bg-white/10 backdrop-blur-md text-white border border-white/20 hover:bg-white/20"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Play className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  Mood Detection
                </span>
              </button>

              <button
                onClick={() => setActiveView("history")}
                className={`group px-8 py-4 rounded-2xl font-semibold text-lg transition-all duration-300 transform hover:scale-105 ${
                  activeView === "history"
                    ? "bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-2xl shadow-purple-500/25"
                    : "bg-white/10 backdrop-blur-md text-white border border-white/20 hover:bg-white/20"
                }`}
              >
                <span className="flex items-center gap-2">
                  <History className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  Mood History
                </span>
              </button>

              <button
                onClick={() => setActiveView("offline")}
                className={`group px-8 py-4 rounded-2xl font-semibold text-lg transition-all duration-300 transform hover:scale-105 ${
                  activeView === "offline"
                    ? "bg-gradient-to-r from-green-500 to-teal-600 text-white shadow-2xl shadow-green-500/25"
                    : "bg-white/10 backdrop-blur-md text-white border border-white/20 hover:bg-white/20"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Download className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  Offline Playlists
                </span>
              </button>

              <button
                onClick={() => setIsDrivingMode(!isDrivingMode)}
                className={`group px-8 py-4 rounded-2xl font-semibold text-lg transition-all duration-300 transform hover:scale-105 ${
                  isDrivingMode && activeView === "main"
                    ? "bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-2xl shadow-orange-500/25"
                    : "bg-white/10 backdrop-blur-md text-white border border-white/20 hover:bg-white/20"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Car className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  Driving Mode
                </span>
              </button>
            </div>

            {/* Feature Summary Pills */}
            <div className="flex flex-wrap justify-center gap-3 mb-8">
              <div className="bg-white/10 backdrop-blur-md rounded-full px-4 py-2 border border-white/20">
                <span className="text-white/80 text-sm">
                  ✨ Real-time Analysis
                </span>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-full px-4 py-2 border border-white/20">
                <span className="text-white/80 text-sm">
                  🎵 Auto Playlist Generation
                </span>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-full px-4 py-2 border border-white/20">
                <span className="text-white/80 text-sm">📊 Mood Tracking</span>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-full px-4 py-2 border border-white/20">
                <span className="text-white/80 text-sm">
                  📱 Offline Support
                </span>
              </div>
            </div>
          </div>

          {/* Feature Cards - Only show on main view */}
          {activeView === "main" && (
            <div className="grid md:grid-cols-3 gap-8 mb-16">
              <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20 hover:bg-white/15 transition-all duration-300 group">
                <div className="bg-gradient-to-r from-blue-500 to-cyan-500 w-16 h-16 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Camera className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">
                  Facial Recognition
                </h3>
                <p className="text-white/70">
                  Advanced PyTorch models detect emotions across diverse ethnic
                  groups with high accuracy.
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20 hover:bg-white/15 transition-all duration-300 group">
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 w-16 h-16 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Mic className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">
                  Voice Analysis
                </h3>
                <p className="text-white/70">
                  Multimodal analysis incorporates voice tone and contextual
                  data for precise mood detection.
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20 hover:bg-white/15 transition-all duration-300 group">
                <div className="bg-gradient-to-r from-green-500 to-emerald-500 w-16 h-16 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Shield className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">
                  Driver Safety
                </h3>
                <p className="text-white/70">
                  Specialized driving mode enhances road safety by managing
                  emotional states during driving.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-12">{renderMainContent()}</div>

      {/* Technology Section - Only show on main view */}
      {activeView === "main" && (
        <div className="bg-black/20 backdrop-blur-sm py-20">
          <div className="container mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-white mb-6">
                Powered by Advanced AI
              </h2>
              <p className="text-xl text-white/70 max-w-2xl mx-auto">
                Built with cutting-edge technologies to deliver accurate emotion
                recognition and personalized music experiences.
              </p>
            </div>

            <div className="grid md:grid-cols-4 gap-8">
              {[
                {
                  icon: Brain,
                  label: "PyTorch Deep Learning",
                  desc: "Neural networks trained on hybrid datasets",
                },
                {
                  icon: Music,
                  label: "Custom Streaming",
                  desc: "Built-in music platform with curated playlists",
                },
                {
                  icon: Heart,
                  label: "Emotion Mapping",
                  desc: "Real-time mood to music correlation",
                },
                {
                  icon: Zap,
                  label: "Real-time Processing",
                  desc: "Instant emotion detection and playlist generation",
                },
              ].map((tech, index) => (
                <div key={index} className="text-center group">
                  <div className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                    <tech.icon className="w-10 h-10 text-blue-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">
                    {tech.label}
                  </h3>
                  <p className="text-white/60 text-sm">{tech.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Index;
