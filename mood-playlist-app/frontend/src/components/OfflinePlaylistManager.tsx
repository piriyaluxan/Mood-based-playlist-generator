import React, { useState, useEffect } from "react";
import {
  Download,
  Wifi,
  WifiOff,
  Play,
  Pause,
  SkipForward,
  Volume2,
  Check,
} from "lucide-react";

interface OfflinePlaylist {
  id: string;
  name: string;
  mood: string;
  tracks: Array<{
    title: string;
    artist: string;
    duration: string;
    downloaded: boolean;
    size: string;
  }>;
  totalSize: string;
  downloadProgress: number;
  isDownloaded: boolean;
}

const OfflinePlaylistManager: React.FC = () => {
  const [isOffline, setIsOffline] = useState(false);
  const [offlinePlaylists, setOfflinePlaylists] = useState<OfflinePlaylist[]>(
    []
  );
  const [downloadingPlaylists, setDownloadingPlaylists] = useState<Set<string>>(
    new Set()
  );
  const [currentlyPlaying, setCurrentlyPlaying] = useState<string | null>(null);

  useEffect(() => {
    // Initialize with some mock offline playlists
    const mockPlaylists: OfflinePlaylist[] = [
      {
        id: "1",
        name: "Happy Vibes Offline",
        mood: "happy",
        tracks: [
          {
            title: "Good as Hell",
            artist: "Lizzo",
            duration: "3:45",
            downloaded: true,
            size: "5.2 MB",
          },
          {
            title: "Happy",
            artist: "Pharrell Williams",
            duration: "3:53",
            downloaded: true,
            size: "5.5 MB",
          },
          {
            title: "Can't Stop the Feeling",
            artist: "Justin Timberlake",
            duration: "3:56",
            downloaded: false,
            size: "5.6 MB",
          },
        ],
        totalSize: "16.3 MB",
        downloadProgress: 75,
        isDownloaded: false,
      },
      {
        id: "2",
        name: "Calm Drive Mix",
        mood: "neutral",
        tracks: [
          {
            title: "Weightless",
            artist: "Marconi Union",
            duration: "8:10",
            downloaded: true,
            size: "11.2 MB",
          },
          {
            title: "Clair de Lune",
            artist: "Debussy",
            duration: "5:12",
            downloaded: true,
            size: "7.3 MB",
          },
          {
            title: "River",
            artist: "Joni Mitchell",
            duration: "4:05",
            downloaded: true,
            size: "5.8 MB",
          },
        ],
        totalSize: "24.3 MB",
        downloadProgress: 100,
        isDownloaded: true,
      },
    ];
    setOfflinePlaylists(mockPlaylists);

    // Simulate network status changes
    const interval = setInterval(() => {
      setIsOffline(Math.random() > 0.7);
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const downloadPlaylist = (playlistId: string) => {
    setDownloadingPlaylists((prev) => new Set(prev).add(playlistId));

    // Simulate download progress
    let progress = 0;
    const downloadInterval = setInterval(() => {
      progress += Math.random() * 20;
      if (progress >= 100) {
        progress = 100;
        clearInterval(downloadInterval);
        setDownloadingPlaylists((prev) => {
          const newSet = new Set(prev);
          newSet.delete(playlistId);
          return newSet;
        });

        setOfflinePlaylists((prev) =>
          prev.map((playlist) =>
            playlist.id === playlistId
              ? {
                  ...playlist,
                  downloadProgress: 100,
                  isDownloaded: true,
                  tracks: playlist.tracks.map((track) => ({
                    ...track,
                    downloaded: true,
                  })),
                }
              : playlist
          )
        );
      } else {
        setOfflinePlaylists((prev) =>
          prev.map((playlist) =>
            playlist.id === playlistId
              ? { ...playlist, downloadProgress: progress }
              : playlist
          )
        );
      }
    }, 500);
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

  return (
    <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-r from-green-500 to-teal-500 w-12 h-12 rounded-2xl flex items-center justify-center">
            <Download className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-white">Offline Playlists</h2>
            <p className="text-white/70">
              Download playlists for offline listening
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-xl ${
              isOffline
                ? "bg-red-500/20 text-red-400"
                : "bg-green-500/20 text-green-400"
            }`}
          >
            {isOffline ? (
              <WifiOff className="w-4 h-4" />
            ) : (
              <Wifi className="w-4 h-4" />
            )}
            <span className="text-sm font-medium">
              {isOffline ? "Offline Mode" : "Online"}
            </span>
          </div>
        </div>
      </div>

      {/* Storage Info */}
      <div className="bg-black/30 rounded-2xl p-6 mb-8">
        <div className="grid md:grid-cols-3 gap-6">
          <div>
            <h4 className="text-white font-medium mb-2">Downloaded Storage</h4>
            <div className="text-2xl font-bold text-white">847 MB</div>
            <div className="text-white/60 text-sm">of 2 GB available</div>
          </div>
          <div>
            <h4 className="text-white font-medium mb-2">
              Downloaded Playlists
            </h4>
            <div className="text-2xl font-bold text-white">
              {offlinePlaylists.filter((p) => p.isDownloaded).length}
            </div>
            <div className="text-white/60 text-sm">ready for offline use</div>
          </div>
          <div>
            <h4 className="text-white font-medium mb-2">Auto-Download</h4>
            <div className="flex items-center gap-2">
              <div className="bg-green-500 w-3 h-3 rounded-full"></div>
              <span className="text-white text-sm">Enabled for favorites</span>
            </div>
          </div>
        </div>
      </div>

      {/* Offline Playlists */}
      <div className="space-y-6">
        {offlinePlaylists.map((playlist) => (
          <div key={playlist.id} className="bg-black/30 rounded-2xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-4">
                <div
                  className={`w-16 h-16 rounded-2xl bg-gradient-to-r ${getMoodColor(
                    playlist.mood
                  )} flex items-center justify-center`}
                >
                  <Volume2 className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">
                    {playlist.name}
                  </h3>
                  <p className="text-white/70 capitalize">
                    {playlist.mood} mood • {playlist.tracks.length} tracks
                  </p>
                  <p className="text-white/50 text-sm">{playlist.totalSize}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {playlist.isDownloaded ? (
                  <div className="flex items-center gap-2 bg-green-500/20 text-green-400 px-3 py-2 rounded-xl">
                    <Check className="w-4 h-4" />
                    <span className="text-sm">Downloaded</span>
                  </div>
                ) : downloadingPlaylists.has(playlist.id) ? (
                  <div className="bg-blue-500/20 text-blue-400 px-3 py-2 rounded-xl">
                    <span className="text-sm">
                      Downloading... {playlist.downloadProgress.toFixed(0)}%
                    </span>
                  </div>
                ) : (
                  <button
                    onClick={() => downloadPlaylist(playlist.id)}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-xl transition-colors"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                )}

                <button
                  onClick={() =>
                    setCurrentlyPlaying(
                      currentlyPlaying === playlist.id ? null : playlist.id
                    )
                  }
                  className="bg-purple-500 hover:bg-purple-600 text-white p-2 rounded-xl transition-colors"
                >
                  {currentlyPlaying === playlist.id ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Download Progress */}
            {downloadingPlaylists.has(playlist.id) && (
              <div className="mb-4">
                <div className="bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-blue-400 to-blue-600 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${playlist.downloadProgress}%` }}
                  ></div>
                </div>
              </div>
            )}

            {/* Track List */}
            <div className="space-y-2">
              {playlist.tracks.map((track, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between bg-white/5 rounded-xl p-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        track.downloaded ? "bg-green-400" : "bg-gray-400"
                      }`}
                    ></div>
                    <div>
                      <span className="text-white font-medium">
                        {track.title}
                      </span>
                      <div className="flex items-center gap-2 text-white/60 text-sm">
                        <span>{track.artist}</span>
                        <span>•</span>
                        <span>{track.duration}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-white/50 text-sm">{track.size}</span>
                    {track.downloaded ? (
                      <Check className="w-4 h-4 text-green-400" />
                    ) : (
                      <Download className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Offline Mode Notice */}
      {isOffline && (
        <div className="mt-8 bg-gradient-to-r from-orange-900/50 to-red-900/50 rounded-2xl p-6 border border-orange-500/30">
          <div className="flex items-center gap-3">
            <WifiOff className="w-6 h-6 text-orange-400" />
            <div>
              <h3 className="text-lg font-semibold text-white">
                Offline Mode Active
              </h3>
              <p className="text-white/80">
                Only downloaded playlists are available. Connect to the internet
                to access more content.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OfflinePlaylistManager;
