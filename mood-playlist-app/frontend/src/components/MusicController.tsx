import React, { useState, useEffect } from "react";
import { Music, Play, Pause, Volume2, VolumeX, SkipForward, Folder} from "lucide-react";
import { Socket } from "socket.io-client";
import { toast } from "sonner";

interface MusicControllerProps {
  currentMood: string;
  musicPlaying: boolean;
  socket: Socket | null;
}

interface MusicFolder {
  folder_path: string;
  files: string[];
  count: number;
}

const MusicController: React.FC<MusicControllerProps> = ({
  currentMood,
  musicPlaying,

}) => {
  const [musicFolders, setMusicFolders] = useState<Record<string, MusicFolder>>({});
  const [currentPlaylist, setCurrentPlaylist] = useState<string | null>(null);
  const [volume, setVolume] = useState(70);
  const [isMuted, setIsMuted] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);

  // Fetch music folders on component mount
  useEffect(() => {
    fetchMusicFolders();
  }, []);

  const fetchMusicFolders = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/music/folders");
      const data = await response.json();
      setMusicFolders(data);
    } catch (error) {
      console.error("Error fetching music folders:", error);
      toast.error("Failed to load music folders");
    }
  };

  const controlMusic = async (action: string, emotion?: string) => {
    try {
      const response = await fetch("http://localhost:5000/api/music/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, emotion })
      });

      const data = await response.json();
      
      if (data.status === "success") {
        if (action === "play" && emotion) {
          setCurrentPlaylist(emotion);
        } else if (action === "stop") {
          setCurrentPlaylist(null);
        }
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error("Error controlling music:", error);
      toast.error("Failed to control music");
    }
  };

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

  const getMoodEmoji = (mood: string) => {
    const emojis = {
      happy: "😊",
      sad: "😢",
      neutral: "😐",
      angry: "😠",
      sleepy: "😴",
    };
    return emojis[mood as keyof typeof emojis] || "😐";
  };

  const moods = ["happy", "sad", "neutral", "angry", "sleepy"];

  return (
    <div className="space-y-6">
      {/* Music Controller Header */}
      <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/20">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-purple-500 to-pink-500 w-12 h-12 rounded-2xl flex items-center justify-center">
              <Music className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Music Controller</h2>
              <p className="text-white/70">AI-powered music selection based on emotions</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => setAutoPlay(!autoPlay)}
              className={`px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                autoPlay
                  ? 'bg-green-500 hover:bg-green-600 text-white'
                  : 'bg-gray-500 hover:bg-gray-600 text-white'
              }`}
            >
              Auto-Play {autoPlay ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>

      {/* Current Playing */}
      <div className={`bg-gradient-to-r ${getMoodColor(currentMood)} rounded-3xl p-6 relative overflow-hidden`}>
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center text-2xl">
                {getMoodEmoji(currentMood)}
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">
                  {currentPlaylist ? `${currentPlaylist.charAt(0).toUpperCase() + currentPlaylist.slice(1)} Playlist` : 'No Playlist Selected'}
                </h3>
                <p className="text-white/80">
                  {musicPlaying ? 'Now Playing' : 'Ready to Play'} • Current Mood: {currentMood}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => controlMusic(musicPlaying ? "pause" : "play", currentMood)}
                className="bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white p-3 rounded-xl transition-all duration-300"
              >
                {musicPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
              </button>
              <button
                onClick={() => controlMusic("stop")}
                className="bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white p-3 rounded-xl transition-all duration-300"
              >
                <stop className="w-6 h-6" />
              </button>
              <button
                onClick={() => controlMusic("play", currentMood)}
                className="bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white p-3 rounded-xl transition-all duration-300"
              >
                <SkipForward className="w-6 h-6" />
              </button>
            </div>
          </div>
          
          {/* Volume Control */}
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="text-white/80 hover:text-white transition-colors"
            >
              {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <div className="flex-1 max-w-32">
              <input
                type="range"
                min="0"
                max="100"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <span className="text-white/80 text-sm w-12">{volume}%</span>
          </div>
        </div>
      </div>

      {/* Music Library */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Available Playlists */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
          <h3 className="text-xl font-semibold text-white mb-4">Available Playlists</h3>
          <div className="space-y-3">
            {moods.map((mood) => {
              const folderData = musicFolders[mood];
              return (
                <div
                  key={mood}
                  className={`bg-gradient-to-r ${getMoodColor(mood)} rounded-xl p-4 cursor-pointer transition-all duration-300 hover:scale-105 ${
                    currentPlaylist === mood ? 'ring-2 ring-white' : ''
                  }`}
                  onClick={() => controlMusic("play", mood)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="text-2xl">{getMoodEmoji(mood)}</div>
                      <div>
                        <h4 className="text-white font-semibold capitalize">{mood} Playlist</h4>
                        <p className="text-white/80 text-sm">
                          {folderData?.count || 0} songs available
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {currentPlaylist === mood && musicPlaying && (
                        <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                      )}
                      <Play className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Folder Management */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
          <h3 className="text-xl font-semibold text-white mb-4">Music Folders</h3>
          <div className="space-y-3">
            {Object.entries(musicFolders).map(([emotion, folder]) => (
              <div key={emotion} className="bg-black/30 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Folder className="w-4 h-4 text-blue-400" />
                    <span className="text-white font-medium capitalize">{emotion}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-white/70 text-sm">{folder.count} files</span>
                    {/* <button
                      onClick={() => {
                        // Open file explorer or upload dialog
                        toast.info(`Add music files to: ${folder.folder_path}`);
                      }}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-lg text-sm transition-colors"
                    >
                      {/* <Upload className="w-3 h-3 mr-1 inline" />
                      Add Songs
                    </button> */}
                  </div>
                </div>
                <div className="text-xs text-white/50 mb-2">
                  Path: {folder.folder_path}
                </div>
                {folder.files.length > 0 && (
                  <div className="space-y-1">
                    {folder.files.slice(0, 3).map((file, index) => (
                      <div key={index} className="text-xs text-white/70 flex items-center gap-2">
                        <div className="w-1 h-1 bg-white/40 rounded-full"></div>
                        <span>{file}</span>
                      </div>
                    ))}
                    {folder.files.length > 3 && (
                      <div className="text-xs text-white/50">
                        ... and {folder.files.length - 3} more files
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Music Settings */}
      {/* <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
        <h3 className="text-xl font-semibold text-white mb-4">Music Settings</h3>
        <div className="grid md:grid-cols-3 gap-6">
          <div>
            <h4 className="text-white font-medium mb-2">Auto-Play Settings</h4>
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={autoPlay}
                  onChange={(e) => setAutoPlay(e.target.checked)}
                  className="rounded"
                />
                <span className="text-white/80 text-sm">Enable auto-play on mood change</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  defaultChecked={true}
                  className="rounded"
                />
                <span className="text-white/80 text-sm">Loop current playlist</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  defaultChecked={false}
                  className="rounded"
                />
                <span className="text-white/80 text-sm">Shuffle mode</span>
              </label>
            </div>
          </div>
          
          <div>
            <h4 className="text-white font-medium mb-2">Volume Control</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-white/80 text-sm w-16">Master:</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="flex-1 h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-white/80 text-sm w-10">{volume}%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white/80 text-sm w-16">Alert:</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  defaultValue="80"
                  className="flex-1 h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-white/80 text-sm w-10">80%</span>
              </div>
            </div>
          </div>
          
          <div>
            <h4 className="text-white font-medium mb-2">File Formats</h4>
            <div className="space-y-1 text-sm text-white/70">
              <div>• MP3 (recommended)</div>
              <div>• WAV (high quality)</div>
              <div>• OGG (open format)</div>
              <div>• FLAC (lossless)</div>
            </div>
          </div>
        </div>
      </div> */}


    </div>
  );
};

export default MusicController;