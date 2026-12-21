import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AppState, Platform } from "react-native";
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioPlayer } from "expo-audio";
import { type Track } from "@/data/home";
import { isAudioTrack, useLibrary } from "@/context/LibraryContext";
import { resolveStream } from "@/services/musicApi";

export type RepeatMode = "off" | "all" | "one";
export type SleepTimerOption = "Off" | "15m" | "30m" | "45m" | "Track";
export interface QueueTrack extends Track { album?: string; durationSeconds: number; }
function durationOf(duration: string) {
  const values = duration.split(":").map(Number);
  return values.length === 2 && values.every(Number.isFinite) ? values[0] * 60 + values[1] : 0;
}
function toQueueTrack(track: Track): QueueTrack {
  return { ...track, album: track.provider === "audius" ? "Audius" : track.provider === "jamendo" ? "Jamendo" : undefined, durationSeconds: durationOf(track.duration) };
}
const EMPTY_TRACK: QueueTrack = {
  id: "none", title: "Nothing playing", artist: "Choose a song", duration: "0:00",
  durationSeconds: 0, artwork: require("@/assets/images/stitch/artwork_2.jpg"),
};
type Snapshot = { playing: boolean; currentTime: number; duration: number; finished: boolean; error: string | null; loaded: boolean; buffering: boolean; };
const EMPTY_STATUS: Snapshot = { playing: false, currentTime: 0, duration: 0, finished: false, error: null, loaded: false, buffering: false };
interface PlayerContextValue {
  queue: QueueTrack[]; currentTrack: QueueTrack; hasTrack: boolean; isPlaying: boolean; isLoading: boolean;
  playbackError: string | null; progress: number; elapsedSeconds: number; durationSeconds: number;
  isShuffle: boolean; repeatMode: RepeatMode; sleepTimer: SleepTimerOption; isCurrentFavorite: boolean;
  playTrack: (track: Track, queue?: Track[]) => void;
  togglePlayPause: () => void; pausePlayback: () => void; nextTrack: () => void; prevTrack: () => void;
  seekToRatio: (ratio: number) => void; toggleShuffle: () => void; cycleRepeatMode: () => void;
  toggleFavorite: () => void; setSleepTimer: (option: SleepTimerOption) => void;
  playNext: (track: Track) => void; addToQueue: (track: Track) => void; removeFromQueue: (id: string) => void;
}
const PlayerContext = createContext<PlayerContextValue | null>(null);
const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
function AudioBridge({ playerRef, onStatus }: { playerRef: React.MutableRefObject<AudioPlayer | null>; onStatus: (s: Snapshot) => void }) {
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);
  useEffect(() => { playerRef.current = player; return () => { playerRef.current = null; }; }, [player, playerRef]);
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" }).catch((e) => console.warn("Audio mode", e));
  }, []);
  useEffect(() => {
    onStatus({ playing: Boolean(status.playing), currentTime: Number.isFinite(status.currentTime) ? status.currentTime : 0,
      duration: Number.isFinite(status.duration) ? status.duration : 0, finished: status.didJustFinish,
      error: status.error, loaded: status.isLoaded, buffering: status.isBuffering });
  }, [onStatus, status.playing, status.currentTime, status.duration, status.didJustFinish, status.error, status.isLoaded, status.isBuffering]);
  return null;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const client = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const { favorites, toggleFavorite: saveFavorite, recordPlayed } = useLibrary();
  const playerRef = useRef<AudioPlayer | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const loadedTrack = useRef<string | null>(null);
  const recordedTrack = useRef<string | null>(null);
  const finishHandled = useRef(false);
  const deadline = useRef<number | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueueTrack[]>([]);
  const [currentTrack, setCurrentTrack] = useState<QueueTrack>(EMPTY_TRACK);
  const [status, setStatus] = useState<Snapshot>(EMPTY_STATUS);
  const [isLoading, setLoading] = useState(false);
  const [playbackError, setError] = useState<string | null>(null);
  const [isShuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeat] = useState<RepeatMode>("off");
  const [sleepTimer, setSleep] = useState<SleepTimerOption>("Off");
  const hasTrack = currentTrack.id !== "none";
  const onStatus = useCallback((snapshot: Snapshot) => setStatus(snapshot), []);
  useEffect(() => () => controllerRef.current?.abort(), []);

  const pausePlayback = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setLoading(false);
    try { playerRef.current?.pause(); } catch { /* player not ready */ }
  }, []);
  const start = useCallback(async (track: Track, nextQueue?: Track[]) => {
    if (!isAudioTrack(track)) { setError("Use Videos for YouTube results."); return; }
    pausePlayback();
    loadedTrack.current = null; setLoadedId(null);
    recordedTrack.current = null;
    finishHandled.current = false;
    setStatus(EMPTY_STATUS); setCurrentTrack(toQueueTrack(track)); setError(null);
    const tracks = (nextQueue ?? [track]).filter(isAudioTrack);
    if (nextQueue) {
      const unique = [...new Map([track, ...tracks].map((t) => [t.id, t])).values()];
      // Preserve the caller's list order when it already contains the selected track.
      const order = tracks.some((t) => t.id === track.id) ? [...new Map(tracks.map((t) => [t.id, t])).values()] : unique;
      setQueue(order.map(toQueueTrack));
    } else setQueue((old) => old.some((t) => t.id === track.id) ? old : [toQueueTrack(track), ...old]);
    const controller = new AbortController(); controllerRef.current = controller;
    setLoading(true);
    try {
      const url = await resolveStream(track, controller.signal);
      if (controller.signal.aborted) return;
      const player = playerRef.current;
      if (!player) throw new Error("Audio player is not ready. Tap Play to retry.");
      player.replace({ uri: url });
      loadedTrack.current = track.id; setLoadedId(track.id);
      if (Platform.OS !== "web") {
        try { player.setActiveForLockScreen(true, {
          title: track.title, artist: track.artist,
          ...(typeof track.artwork === "object" ? { artworkUrl: track.artwork.uri } : {}),
        }); } catch (e) { console.warn("Lock screen controls unavailable", e); }
      }
      player.play();
    } catch (e) {
      if (!controller.signal.aborted) { loadedTrack.current = null; setLoadedId(null); setError(e instanceof Error ? e.message : "Unable to play this song"); }
    } finally { if (!controller.signal.aborted) setLoading(false); }
  }, [pausePlayback]);
  const playTrack = useCallback((track: Track, nextQueue?: Track[]) => { void start(track, nextQueue); }, [start]);
  const nextTrack = useCallback(() => {
    if (!queue.length) return;
    const index = queue.findIndex((t) => t.id === currentTrack.id);
    if (isShuffle && queue.length > 1) {
      const alternatives = queue.filter((t) => t.id !== currentTrack.id);
      void start(alternatives[Math.floor(Math.random() * alternatives.length)]); return;
    }
    if (index + 1 < queue.length) void start(queue[index + 1]);
    else if (repeatMode === "all") void start(queue[0]);
  }, [queue, currentTrack.id, isShuffle, repeatMode, start]);
  const prevTrack = useCallback(() => {
    if (status.currentTime > 3 && loadedTrack.current === currentTrack.id) { void playerRef.current?.seekTo(0); return; }
    const index = queue.findIndex((t) => t.id === currentTrack.id);
    if (index > 0) void start(queue[index - 1]);
    else if (repeatMode === "all" && queue.length > 1) void start(queue[queue.length - 1]);
    else if (loadedTrack.current === currentTrack.id) void playerRef.current?.seekTo(0);
  }, [queue, currentTrack.id, status.currentTime, repeatMode, start]);
  const togglePlayPause = useCallback(() => {
    if (!hasTrack || isLoading) return;
    if (status.playing && loadedTrack.current === currentTrack.id && !status.error && !playbackError) { pausePlayback(); return; }
    if (loadedTrack.current !== currentTrack.id || status.error || playbackError) { void start(currentTrack); return; }
    const player = playerRef.current;
    if (!player) return;
    if (status.finished || (status.duration > 0 && status.currentTime >= status.duration - 0.2)) {
      finishHandled.current = false;
      void player.seekTo(0).then(() => player.play()).catch(() => void start(currentTrack));
    } else player.play();
  }, [hasTrack, isLoading, status, playbackError, currentTrack, start, pausePlayback]);
  const seekToRatio = useCallback((ratio: number) => {
    if (loadedTrack.current !== currentTrack.id || !Number.isFinite(ratio) || status.duration <= 0) return;
    void playerRef.current?.seekTo(Math.max(0, Math.min(1, ratio)) * status.duration);
  }, [currentTrack.id, status.duration]);
  useEffect(() => {
    if (status.playing && loadedTrack.current === currentTrack.id && recordedTrack.current !== currentTrack.id) {
      recordedTrack.current = currentTrack.id; recordPlayed(currentTrack);
    }
  }, [status.playing, currentTrack, recordPlayed]);
  useEffect(() => {
    if (!status.finished) { finishHandled.current = false; return; }
    if (isLoading || !hasTrack || loadedTrack.current !== currentTrack.id || finishHandled.current) return;
    const timer = setTimeout(() => {
      if (finishHandled.current || loadedTrack.current !== currentTrack.id) return;
      finishHandled.current = true;
      if (sleepTimer === "Track" || (deadline.current !== null && Date.now() >= deadline.current)) {
        pausePlayback(); deadline.current = null; setSleep("Off"); return;
      }
      if (repeatMode === "one") { void start(currentTrack); return; }
      nextTrack();
    }, 0);
    return () => clearTimeout(timer);
  }, [status.finished, isLoading, hasTrack, currentTrack, sleepTimer, repeatMode, nextTrack, start, pausePlayback]);
  useEffect(() => {
    if (!hasTrack || isLoading || playbackError || status.error || !status.buffering || loadedTrack.current !== currentTrack.id) return;
    const timer = setTimeout(() => {
      pausePlayback(); loadedTrack.current = null; setLoadedId(null);
      setError("Audio timed out. Tap Play to request a fresh stream.");
    }, 25000);
    return () => clearTimeout(timer);
  }, [hasTrack, isLoading, playbackError, status.error, status.buffering, currentTrack.id, pausePlayback]);
  const setSleepTimer = useCallback((option: SleepTimerOption) => {
    deadline.current = option.endsWith("m") ? Date.now() + parseInt(option, 10) * 60000 : null;
    setSleep(option);
  }, []);
  useEffect(() => {
    if (!sleepTimer.endsWith("m")) return;
    const expire = () => { if (deadline.current !== null && Date.now() >= deadline.current) {
      pausePlayback(); deadline.current = null; setSleep("Off");
    }};
    const timer = setTimeout(expire, Math.max(0, (deadline.current ?? Date.now()) - Date.now()));
    const listener = AppState.addEventListener("change", (state) => { if (state === "active") expire(); });
    return () => { clearTimeout(timer); listener.remove(); };
  }, [sleepTimer, pausePlayback]);
  const playNext = useCallback((track: Track) => {
    if (!isAudioTrack(track) || track.id === currentTrack.id) return;
    setQueue((old) => {
      const remaining = old.filter((t) => t.id !== track.id);
      const index = remaining.findIndex((t) => t.id === currentTrack.id);
      remaining.splice(index + 1, 0, toQueueTrack(track));
      return remaining;
    });
  }, [currentTrack.id]);
  const addToQueue = useCallback((track: Track) => {
    if (isAudioTrack(track)) setQueue((old) => old.some((t) => t.id === track.id) ? old : [...old, toQueueTrack(track)]);
  }, []);
  const removeFromQueue = useCallback((id: string) => {
    if (id !== currentTrack.id) setQueue((old) => old.filter((t) => t.id !== id));
  }, [currentTrack.id]);
  const sourceActive = loadedId === currentTrack.id;
  const durationSeconds = sourceActive && status.duration > 0 ? status.duration : currentTrack.durationSeconds;
  const elapsedSeconds = sourceActive ? status.currentTime : 0;
  const value = useMemo<PlayerContextValue>(() => ({
    queue, currentTrack, hasTrack, isPlaying: sourceActive && status.playing, isLoading: isLoading || (sourceActive && status.buffering && !status.error && !playbackError),
    playbackError: playbackError ?? (sourceActive ? status.error : null), progress: durationSeconds > 0 ? Math.max(0, Math.min(1, elapsedSeconds / durationSeconds)) : 0,
    elapsedSeconds, durationSeconds, isShuffle, repeatMode, sleepTimer, isCurrentFavorite: favorites.some((t) => t.id === currentTrack.id),
    playTrack, togglePlayPause, pausePlayback, nextTrack, prevTrack, seekToRatio, toggleShuffle: () => setShuffle((s) => !s),
    cycleRepeatMode: () => setRepeat((s) => s === "off" ? "all" : s === "all" ? "one" : "off"),
    toggleFavorite: () => saveFavorite(currentTrack), setSleepTimer, playNext, addToQueue, removeFromQueue,
  }), [queue, currentTrack, hasTrack, sourceActive, status, isLoading, playbackError, durationSeconds, elapsedSeconds, isShuffle, repeatMode,
    sleepTimer, favorites, playTrack, togglePlayPause, pausePlayback, nextTrack, prevTrack, seekToRatio, saveFavorite, setSleepTimer, playNext, addToQueue, removeFromQueue]);
  return <PlayerContext.Provider value={value}>{(Platform.OS !== "web" || client) && <AudioBridge playerRef={playerRef} onStatus={onStatus} />}{children}</PlayerContext.Provider>;
}
export function usePlayer() { const value = useContext(PlayerContext); if (!value) throw new Error("PlayerProvider required"); return value; }
