import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  type AudioPlayer,
} from "expo-audio";
import { HOME_FEED, type Track } from "@/data/home";
import { resolveStream } from "@/services/musicApi";

export type RepeatMode = "off" | "all" | "one";
export type SleepTimerOption = "Off" | "15m" | "30m" | "45m" | "Track";

export interface QueueTrack extends Track {
  album?: string;
  durationSeconds: number;
}

function parseDurationSeconds(duration: string): number {
  const parts = duration.split(":").map(Number);
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  return 240;
}

function toQueueTrack(track: Track): QueueTrack {
  return {
    ...track,
    album: "Nocturne Sessions",
    durationSeconds: parseDurationSeconds(track.duration),
  };
}

const DEFAULT_QUEUE: QueueTrack[] = [
  { ...HOME_FEED.recentlyPlayed[0], album: "Nocturne Sessions", durationSeconds: 252 },
  { ...HOME_FEED.recentlyPlayed[1], album: "Sunlit Form", durationSeconds: 234 },
  { ...HOME_FEED.recentlyPlayed[2], album: "Warm Refraction", durationSeconds: 288 },
  { ...HOME_FEED.recentlyPlayed[3], album: "Amber Drift", durationSeconds: 218 },
  { ...HOME_FEED.trendingSpotlight, album: "Monolith", durationSeconds: 282 },
  ...HOME_FEED.recommendedSongs.map((t) => ({
    ...t,
    album: "Late Night Analog",
    durationSeconds: parseDurationSeconds(t.duration),
  })),
];

interface PlayerContextValue {
  queue: QueueTrack[];
  currentTrack: QueueTrack;
  isPlaying: boolean;
  isLoading: boolean;
  playbackError: string | null;
  progress: number;
  elapsedSeconds: number;
  durationSeconds: number;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  sleepTimer: SleepTimerOption;
  isCurrentFavorite: boolean;
  playTrack: (track: Track, nextQueue?: Track[]) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekToRatio: (ratio: number) => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  toggleFavorite: () => void;
  setSleepTimer: (option: SleepTimerOption) => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

interface AudioSnapshot {
  playing: boolean;
  currentTime: number;
  duration: number;
}

const INITIAL_AUDIO_SNAPSHOT: AudioSnapshot = {
  playing: false,
  currentTime: 0,
  duration: 0,
};

function AudioPlayerBridge({
  playerRef,
  onStatus,
}: {
  playerRef: React.MutableRefObject<AudioPlayer | null>;
  onStatus: (snapshot: AudioSnapshot) => void;
}) {
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    playerRef.current = player;
    return () => {
      playerRef.current = null;
    };
  }, [player, playerRef]);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  useEffect(() => {
    onStatus({
      playing: Boolean(status.playing),
      currentTime: Number.isFinite(status.currentTime) ? status.currentTime : 0,
      duration: Number.isFinite(status.duration) ? status.duration : 0,
    });
  }, [status.playing, status.currentTime, status.duration, onStatus]);

  return null;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const playerRef = useRef<AudioPlayer | null>(null);
  const [canMountAudio, setCanMountAudio] = useState<boolean>(
    Platform.OS !== "web"
  );
  const [audioStatus, setAudioStatus] = useState<AudioSnapshot>(
    INITIAL_AUDIO_SNAPSHOT
  );

  const [queue, setQueue] = useState<QueueTrack[]>(DEFAULT_QUEUE);
  const [currentTrack, setCurrentTrack] = useState<QueueTrack>(DEFAULT_QUEUE[0]);
  const [isPlayingDemo, setIsPlayingDemo] = useState<boolean>(true);
  const [demoElapsed, setDemoElapsed] = useState<number>(42);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
  const [sleepTimer, setSleepTimer] = useState<SleepTimerOption>("Off");
  const [favoriteIds, setFavoriteIds] = useState<Record<string, boolean>>({
    [DEFAULT_QUEUE[0].id]: true,
  });

  const abortRef = useRef<AbortController | null>(null);
  const hasRealAudio = Boolean(currentTrack.provider && currentTrack.providerId);

  useEffect(() => {
    if (Platform.OS === "web") {
      setCanMountAudio(true);
    }
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleAudioStatus = useCallback((snapshot: AudioSnapshot) => {
    setAudioStatus((prev) =>
      prev.playing === snapshot.playing &&
      prev.currentTime === snapshot.currentTime &&
      prev.duration === snapshot.duration
        ? prev
        : snapshot
    );
  }, []);

  const startTrack = useCallback(async (track: Track, nextQueue?: Track[]) => {
    abortRef.current?.abort();
    const queueTrack = toQueueTrack(track);
    setCurrentTrack(queueTrack);
    if (nextQueue && nextQueue.length > 0) {
      setQueue(nextQueue.map(toQueueTrack));
    }
    setPlaybackError(null);
    setDemoElapsed(0);

    if (!track.provider || !track.providerId) {
      try {
        playerRef.current?.pause();
      } catch {
        // Ignore if no media is loaded
      }
      setIsLoading(false);
      setIsPlayingDemo(true);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    try {
      const audioUrl = await resolveStream(track, controller.signal);
      if (controller.signal.aborted) return;
      const player = playerRef.current;
      if (!player) {
        setPlaybackError("Audio player is not ready yet.");
        return;
      }
      player.replace({ uri: audioUrl });
      player.play();
    } catch (err) {
      if (controller.signal.aborted) return;
      setPlaybackError(
        err instanceof Error ? err.message : "Failed to load audio stream"
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  const isPlaying = hasRealAudio ? audioStatus.playing : isPlayingDemo;
  const durationSeconds =
    hasRealAudio &&
    Number.isFinite(audioStatus.duration) &&
    audioStatus.duration > 0
      ? audioStatus.duration
      : currentTrack.durationSeconds;
  const elapsedSeconds =
    hasRealAudio && Number.isFinite(audioStatus.currentTime)
      ? audioStatus.currentTime
      : demoElapsed;
  const progress =
    Number.isFinite(durationSeconds) && durationSeconds > 0
      ? Math.min(1, Math.max(0, elapsedSeconds / durationSeconds))
      : 0;

  const nextTrack = useCallback(() => {
    if (queue.length === 0) return;
    const idx = queue.findIndex((t) => t.id === currentTrack.id);
    const nextIdx = isShuffle
      ? Math.floor(Math.random() * queue.length)
      : idx === -1
      ? 0
      : (idx + 1) % queue.length;
    void startTrack(queue[nextIdx]);
  }, [queue, currentTrack.id, isShuffle, startTrack]);

  const prevTrack = useCallback(() => {
    if (queue.length === 0) return;
    const idx = queue.findIndex((t) => t.id === currentTrack.id);
    const prevIdx = idx <= 0 ? queue.length - 1 : (idx - 1) % queue.length;
    void startTrack(queue[prevIdx]);
  }, [queue, currentTrack.id, startTrack]);

  const togglePlayPause = useCallback(() => {
    if (hasRealAudio) {
      const player = playerRef.current;
      if (!player) return;
      if (audioStatus.playing) {
        player.pause();
      } else {
        player.play();
      }
    } else {
      setIsPlayingDemo((prev) => !prev);
    }
  }, [hasRealAudio, audioStatus.playing]);

  const seekToRatio = useCallback(
    (ratio: number) => {
      if (
        !Number.isFinite(ratio) ||
        !Number.isFinite(durationSeconds) ||
        durationSeconds <= 0
      ) {
        return;
      }
      const clamped = Math.max(0, Math.min(1, ratio));
      const target = clamped * durationSeconds;
      if (!Number.isFinite(target) || target < 0) return;
      if (hasRealAudio) {
        const player = playerRef.current;
        if (!player) return;
        const maxDuration =
          Number.isFinite(audioStatus.duration) && audioStatus.duration > 0
            ? audioStatus.duration
            : durationSeconds;
        const safeTarget = Math.min(target, maxDuration);
        if (Number.isFinite(safeTarget) && safeTarget >= 0) {
          void player.seekTo(safeTarget);
        }
      } else {
        setDemoElapsed(Math.round(target));
      }
    },
    [durationSeconds, hasRealAudio, audioStatus.duration]
  );

  const value = useMemo<PlayerContextValue>(
    () => ({
      queue,
      currentTrack,
      isPlaying,
      isLoading,
      playbackError,
      progress,
      elapsedSeconds,
      durationSeconds,
      isShuffle,
      repeatMode,
      sleepTimer,
      isCurrentFavorite: Boolean(favoriteIds[currentTrack.id]),
      playTrack: (track: Track, nextQueue?: Track[]) => {
        void startTrack(track, nextQueue);
      },
      togglePlayPause,
      nextTrack,
      prevTrack,
      seekToRatio,
      toggleShuffle: () => setIsShuffle((prev) => !prev),
      cycleRepeatMode: () =>
        setRepeatMode((prev) =>
          prev === "off" ? "all" : prev === "all" ? "one" : "off"
        ),
      toggleFavorite: () =>
        setFavoriteIds((prev) => ({
          ...prev,
          [currentTrack.id]: !prev[currentTrack.id],
        })),
      setSleepTimer,
    }),
    [
      queue,
      currentTrack,
      isPlaying,
      isLoading,
      playbackError,
      progress,
      elapsedSeconds,
      durationSeconds,
      isShuffle,
      repeatMode,
      sleepTimer,
      favoriteIds,
      startTrack,
      togglePlayPause,
      nextTrack,
      prevTrack,
      seekToRatio,
    ]
  );

  return (
    <PlayerContext.Provider value={value}>
      {canMountAudio && (
        <AudioPlayerBridge
          playerRef={playerRef}
          onStatus={handleAudioStatus}
        />
      )}
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error("usePlayer must be used within a PlayerProvider");
  }
  return ctx;
}
