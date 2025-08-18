import React from "react";
import { Play, Heart, Music } from "lucide-react";

interface PlaylistRecommendationsProps {
  currentMood: string;
}

const PlaylistRecommendations: React.FC<PlaylistRecommendationsProps> = ({
  currentMood,
}) => {
  const playlistData = {
    happy: {
      primary: {
        name: "Uplifting Vibes",
        description: "Feel-good tracks to amplify your joy",
        tracks: [
          "Good as Hell - Lizzo",
          "Happy - Pharrell Williams",
          "Can't Stop the Feeling - Justin Timberlake",
        ],
        color: "from-yellow-400 to-orange-500",
      },
      secondary: [
        { name: "Morning Energy", tracks: 12, duration: "45 min" },
        { name: "Dance Party", tracks: 18, duration: "1h 2min" },
        { name: "Feel Good Classics", tracks: 15, duration: "52 min" },
      ],
    },
    sad: {
      primary: {
        name: "Melancholic Melodies",
        description: "Soothing songs for emotional healing",
        tracks: [
          "The Night We Met - Lord Huron",
          "Breathe Me - Sia",
          "Mad World - Gary Jules",
        ],
        color: "from-blue-400 to-blue-600",
      },
      secondary: [
        { name: "Rainy Day Blues", tracks: 14, duration: "48 min" },
        { name: "Emotional Ballads", tracks: 16, duration: "58 min" },
        { name: "Healing Sounds", tracks: 20, duration: "1h 15min" },
      ],
    },
    neutral: {
      primary: {
        name: "Balanced Beats",
        description: "Perfect mix for a calm mindset",
        tracks: [
          "Weightless - Marconi Union",
          "Clair de Lune - Debussy",
          "Aqueous Transmission - Incubus",
        ],
        color: "from-gray-400 to-gray-600",
      },
      secondary: [
        { name: "Ambient Focus", tracks: 22, duration: "1h 30min" },
        { name: "Chill Vibes", tracks: 18, duration: "1h 5min" },
        { name: "Background Beats", tracks: 25, duration: "1h 45min" },
      ],
    },
    angry: {
      primary: {
        name: "Calming Waves",
        description: "Peaceful tracks to cool down tension",
        tracks: [
          "Weightless - Marconi Union",
          "Om Namah Shivaya - Krishna Das",
          "River - Joni Mitchell",
        ],
        color: "from-green-400 to-teal-500",
      },
      secondary: [
        { name: "Anger Management", tracks: 16, duration: "55 min" },
        { name: "Peaceful Mind", tracks: 20, duration: "1h 12min" },
        { name: "Meditation Mix", tracks: 18, duration: "1h 8min" },
      ],
    },
    sleepy: {
      primary: {
        name: "Energy Boost",
        description: "Upbeat tracks to wake you up",
        tracks: [
          "Thunder - Imagine Dragons",
          "Pump It - Black Eyed Peas",
          "Eye of the Tiger - Survivor",
        ],
        color: "from-red-400 to-pink-500",
      },
      secondary: [
        { name: "Wake Up Call", tracks: 15, duration: "50 min" },
        { name: "High Energy", tracks: 20, duration: "1h 15min" },
        { name: "Pump Up", tracks: 18, duration: "1h 2min" },
      ],
    },
  };

  const currentPlaylist =
    playlistData[currentMood as keyof typeof playlistData] ||
    playlistData.neutral;

  return (
    <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20">
      <div className="flex items-center gap-3 mb-8">
        <div
          className={`w-12 h-12 rounded-2xl bg-gradient-to-r ${currentPlaylist.primary.color} flex items-center justify-center`}
        >
          <Music className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white">
            Recommended Playlists
          </h2>
          <p className="text-white/70">
            Based on your current mood:{" "}
            <span className="capitalize font-medium">{currentMood}</span>
          </p>
        </div>
      </div>

      {/* Primary Playlist */}
      <div
        className={`bg-gradient-to-r ${currentPlaylist.primary.color} rounded-2xl p-6 mb-8 relative overflow-hidden`}
      >
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-2xl font-bold text-white mb-2">
                {currentPlaylist.primary.name}
              </h3>
              <p className="text-white/90">
                {currentPlaylist.primary.description}
              </p>
            </div>
            <button className="bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white p-3 rounded-xl transition-all duration-300 hover:scale-110">
              <Play className="w-6 h-6" />
            </button>
          </div>

          <div className="space-y-2 mb-4">
            {currentPlaylist.primary.tracks.map((track, index) => (
              <div
                key={index}
                className="flex items-center gap-3 text-white/90"
              >
                <div className="w-2 h-2 bg-white/60 rounded-full"></div>
                <span className="text-sm">{track}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4 text-white/80 text-sm">
            <div className="flex items-center gap-1">
              <Music className="w-4 h-4" />
              <span>{currentPlaylist.primary.tracks.length} tracks</span>
            </div>
            <div className="flex items-center gap-1">
              <Heart className="w-4 h-4" />
              <span>AI Curated</span>
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Playlists */}
      <div className="space-y-4">
        <h4 className="text-lg font-semibold text-white mb-4">
          More Recommendations
        </h4>
        {currentPlaylist.secondary.map((playlist, index) => (
          <div
            key={index}
            className="bg-black/30 rounded-2xl p-4 hover:bg-black/40 transition-all duration-300 group cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-white/20 to-white/10 rounded-xl flex items-center justify-center">
                  <Music className="w-6 h-6 text-white/70" />
                </div>
                <div>
                  <h5 className="font-semibold text-white group-hover:text-blue-300 transition-colors">
                    {playlist.name}
                  </h5>
                  <div className="flex items-center gap-3 text-white/60 text-sm">
                    <span>{playlist.tracks} tracks</span>
                    <div className="w-1 h-1 bg-white/40 rounded-full"></div>
                    <span>{playlist.duration}</span>
                  </div>
                </div>
              </div>

              <button className="opacity-0 group-hover:opacity-100 bg-white/10 hover:bg-white/20 text-white p-2 rounded-lg transition-all duration-300">
                <Play className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Mood Analysis */}
      <div className="mt-8 bg-black/30 rounded-2xl p-6">
        <h4 className="text-lg font-semibold text-white mb-4">
          Why These Recommendations?
        </h4>
        <div className="space-y-3 text-white/70 text-sm">
          <div className="flex items-start gap-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full mt-2 flex-shrink-0"></div>
            <p>
              AI analysis detected{" "}
              <span className="font-medium text-white capitalize">
                {currentMood}
              </span>{" "}
              emotional state through facial expressions
            </p>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-2 h-2 bg-purple-400 rounded-full mt-2 flex-shrink-0"></div>
            <p>
              Voice tone analysis confirmed emotional patterns with 87%
              confidence
            </p>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-2 h-2 bg-green-400 rounded-full mt-2 flex-shrink-0"></div>
            <p>
              Contextual data suggests music therapy approach for optimal
              emotional balance
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlaylistRecommendations;
