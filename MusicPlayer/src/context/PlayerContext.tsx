import React, { createContext, useContext, useMemo, useState } from "react";
import { HOME_FEED, type Track } from "@/data/home";

interface PlayerContextValue {
  currentTrack: Track;
  isPlaying: boolean;
  progress: number;
  playTrack: (track: Track) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
}

const DEFAULT_QUEUE: Track[] = [
  ...HOME_FEED.recentlyPlayed,
  HOME_FEED.trendingSpotlight,
  ...HOME_FEED.recommendedSongs,
];

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<Track>(
    HOME_FEED.recentlyPlayed[0]
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [progress] = useState<number>(0.4);

  const value = useMemo<PlayerContextValue>(
    () => ({
      currentTrack,
      isPlaying,
      progress,
      playTrack: (track: Track) => {
        setCurrentTrack(track);
        setIsPlaying(true);
      },
      togglePlayPause: () => {
        setIsPlaying((prev) => !prev);
      },
      nextTrack: () => {
        const idx = DEFAULT_QUEUE.findIndex((t) => t.id === currentTrack.id);
        const nextIdx = idx === -1 ? 0 : (idx + 1) % DEFAULT_QUEUE.length;
        setCurrentTrack(DEFAULT_QUEUE[nextIdx]);
        setIsPlaying(true);
      },
    }),
    [currentTrack, isPlaying, progress]
  );

  return (
    <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error("usePlayer must be used within a PlayerProvider");
  }
  return ctx;
}
