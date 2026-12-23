import { useLayoutEffect as useCommandLayoutEffect } from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AppState, Platform } from "react-native";
import { setAudioModeAsync, useAudioPlayer, type AudioPlayer, type AudioStatus } from "expo-audio";
import { refreshArtwork, refreshTrackList } from "@/utils/trackArtwork";
import { type Track } from "@/data/home";
import { isAudioTrack, useLibrary } from "@/context/LibraryContext";
import { useStopVideo } from "@/context/VideoSessionContext";
import { nextItem, nextRepeat, orderedQueue, previousItem, shuffleIds } from "@/utils/playbackOrder";
import { resolveStream } from "@/services/musicApi";
import { samePlaybackSnapshot, type PlaybackSnapshot as Snapshot } from "@/utils/playbackSnapshot";

export type RepeatMode = "off" | "all" | "one";
export type SleepTimerOption = "Off" | "15m" | "30m" | "45m" | "Track";
export interface QueueTrack extends Track { album?: string; durationSeconds: number; }
function durationOf(duration: string) {
  const values = duration.split(":").map(Number);
  return values.length === 2 && values.every(Number.isFinite) ? values[0] * 60 + values[1] : 0;
}
function toQueueTrack(track: Track): QueueTrack {
  return { ...track, album: track.provider === "audius" ? "Audius" : track.provider === "jamendo" ? "Jamendo" : track.provider === "local" ? "Downloads" : undefined, durationSeconds: durationOf(track.duration) };
}
const EMPTY_TRACK: QueueTrack = {
  id: "none", title: "Nothing playing", artist: "Choose a song", duration: "0:00",
  durationSeconds: 0, artwork: require("@/assets/images/stitch/artwork_2.jpg"),
};
const EMPTY_STATUS: Snapshot = { playing: false, currentTime: 0, duration: 0, finished: false, error: null, loaded: false, buffering: false };
interface PlayerContextValue {
  queue: QueueTrack[]; currentTrack: QueueTrack; hasTrack: boolean; isPlaying: boolean; isLoading: boolean;
  playbackError: string | null; progress: number; elapsedSeconds: number; durationSeconds: number;
  isShuffle: boolean; repeatMode: RepeatMode; sleepTimer: SleepTimerOption; isCurrentFavorite: boolean;
  playTrack: (track: Track, queue?: Track[]) => void;
  togglePlayPause: () => void; pausePlayback: () => void; nextTrack: () => void; prevTrack: () => void;
  seekToRatio: (ratio: number) => void; toggleShuffle: () => void; cycleRepeatMode: () => void;
  toggleFavorite: () => void; setSleepTimer: (option: SleepTimerOption) => void;
  playNext: (track: Track) => void; addToQueue: (track: Track) => void; removeFromQueue: (id: string) => void; discardTrack: (id: string) => void;
}
const Commands = createContext<Pick<PlayerContextValue, "playTrack" | "discardTrack"> | null>(null);
export function useLibraryCommands() {
  const value = useContext(Commands);
  if (!value) throw new Error("PlayerProvider required");
  return value;
}
const PlayerContext = createContext<PlayerContextValue | null>(null);
const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
function AudioBridge({ playerRef, onStatus, loop }: { playerRef: React.MutableRefObject<AudioPlayer | null>; onStatus: (s: Snapshot) => void; loop: boolean }) {
  const player = useAudioPlayer(null, { updateInterval: 500 });
  useEffect(() => { playerRef.current = player; return () => { playerRef.current = null; }; }, [player, playerRef]);
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" }).catch((e) => console.warn("Audio mode", e));
  }, []);
  useEffect(() => {
    player.loop = loop;
  }, [player, loop]);
  useEffect(() => {
    // Read each native event directly; didJustFinish is a one-event pulse.
    const onUpdate = (status: AudioStatus) => {
      onStatus({ playing: Boolean(status.playing), currentTime: Number.isFinite(status.currentTime) ? status.currentTime : 0,
        duration: Number.isFinite(status.duration) ? status.duration : 0,
        finished: status.didJustFinish || status.playbackState === "ended",
        error: status.error, loaded: status.isLoaded, buffering: status.isBuffering });
    };
    const sub = player.addListener("playbackStatusUpdate", onUpdate);
    onUpdate(player.currentStatus);
    return () => sub.remove();
  }, [player, onStatus]);
  return null;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const stopVideo = useStopVideo();
  const client = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const { favorites, downloads, toggleFavorite: saveFavorite, recordPlayed } = useLibrary();
  const playerRef = useRef<AudioPlayer | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const loadedTrack = useRef<string | null>(null);
  const publishedMetadata = useRef<string | null>(null);
  const recordedTrack = useRef<string | null>(null);
  const finishArmed = useRef(false);
  const generation = useRef(0);
  const pendingPlay = useRef<{ generation: number; retried: boolean } | null>(null);
  const playRequested = useRef(false);
  const [completion, setCompletion] = useState<{ id: string; generation: number } | null>(null);
  const deadline = useRef<number | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueueTrack[]>([]);
  const [currentTrack, setCurrentTrack] = useState<QueueTrack>(EMPTY_TRACK);
  const [status, setStatus] = useState<Snapshot>(EMPTY_STATUS);
  const [isLoading, setLoading] = useState(false);
  const [playbackError, setError] = useState<string | null>(null);
  const [isShuffle, setShuffle] = useState(false);
  const [shuffleOrder, setShuffleOrder] = useState<string[]>([]);
  const [repeatMode, setRepeat] = useState<RepeatMode>("off");
  const [sleepTimer, setSleep] = useState<SleepTimerOption>("Off");
  const latestArtwork = useMemo(() => new Map(downloads.map((track) => [track.id, track])), [downloads]);
  useEffect(() => {
    setCurrentTrack((track) => refreshArtwork(track, latestArtwork));
    setQueue((tracks) => refreshTrackList(tracks, latestArtwork));
  }, [latestArtwork, currentTrack.id]);
  // Compare primitive values, not the artwork object reference. Native metadata
  // updates can emit playback events, so do not publish the same metadata twice.
  const artworkUrl = typeof currentTrack.artwork === "object" ? currentTrack.artwork.uri : undefined;
  useEffect(() => {
    if (Platform.OS === "web" || loadedId !== currentTrack.id) return;
    const player = playerRef.current;
    if (!player) return;
    const key = JSON.stringify([loadedId, currentTrack.title, currentTrack.artist, artworkUrl]);
    if (publishedMetadata.current === key) return;
    // Mark before calling native code, which may synchronously emit an event.
    publishedMetadata.current = key;
    try {
      player.updateLockScreenMetadata({
        title: currentTrack.title, artist: currentTrack.artist,
        ...(artworkUrl ? { artworkUrl } : {}),
      });
    } catch { publishedMetadata.current = null; }
  }, [loadedId, currentTrack.id, currentTrack.title, currentTrack.artist, artworkUrl]);
  const hasTrack = currentTrack.id !== "none";
  const playOrder = useMemo(() => orderedQueue(queue, shuffleOrder, isShuffle), [queue, shuffleOrder, isShuffle]);
  // Native single-track loop works without re-resolving expiring network URLs.
  // A sleep timer set to Track takes precedence over looping.
  const nativeLoop = sleepTimer !== "Track" && (repeatMode === "one" || (repeatMode === "all" && queue.length === 1));
  const loopRef = useRef(nativeLoop);
  useEffect(() => { loopRef.current = nativeLoop; }, [nativeLoop]);
  const onStatus = useCallback((snapshot: Snapshot) => {
    if (!loadedTrack.current) return;
    // Many native events carry the same values. Return the existing state
    // object in that case instead of causing another provider render.
    setStatus((previous) => samePlaybackSnapshot(previous, snapshot) ? previous : snapshot);
    if (snapshot.playing && snapshot.loaded && !snapshot.buffering && !snapshot.finished) {
      finishArmed.current = true;
      pendingPlay.current = null;
    }
    if (!snapshot.playing && snapshot.loaded && !snapshot.finished && !snapshot.error &&
        pendingPlay.current?.generation === generation.current && !pendingPlay.current.retried) {
      // Some sources prepare asynchronously; retry once after native readiness.
      const request = pendingPlay.current;
      request.retried = true;
      // Never call play() from inside a native status event; it can emit
      // another event synchronously. Retry on the next JS task instead.
      setTimeout(() => {
        if (pendingPlay.current !== request || request.generation !== generation.current || !playRequested.current) return;
        try { playerRef.current?.play(); } catch { /* normal playback error handling */ }
      }, 0);
    }
    if (snapshot.finished && finishArmed.current) {
      finishArmed.current = false;
      pendingPlay.current = null;
      setCompletion({ id: loadedTrack.current, generation: generation.current });
    }
  }, []);
  useEffect(() => () => controllerRef.current?.abort(), []);

  const pausePlayback = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setLoading(false);
    playRequested.current = false; pendingPlay.current = null; finishArmed.current = false;
    setCompletion(null);
    try { playerRef.current?.pause(); } catch { /* player not ready */ }
  }, []);
  const start = useCallback(async (track: Track, nextQueue?: Track[]) => {
    if (!isAudioTrack(track)) { setError("Use Videos for YouTube results."); return; }
    stopVideo();
    pausePlayback();
    loadedTrack.current = null; setLoadedId(null);
    publishedMetadata.current = null;
    recordedTrack.current = null;
    generation.current += 1;
    const requestGeneration = generation.current;
    finishArmed.current = false; setCompletion(null);
    playRequested.current = true;
    setStatus(EMPTY_STATUS); setCurrentTrack(toQueueTrack(track)); setError(null);
    const tracks = (nextQueue ?? [track]).filter(isAudioTrack);
    if (nextQueue) {
      const unique = [...new Map([track, ...tracks].map((t) => [t.id, t])).values()];
      // Preserve the caller's list order when it already contains the selected track.
      const order = tracks.some((t) => t.id === track.id) ? [...new Map(tracks.map((t) => [t.id, t])).values()] : unique;
      setQueue(order.map(toQueueTrack));
      setShuffleOrder(isShuffle ? shuffleIds(order, track.id) : []);
    } else setQueue((old) => old.some((t) => t.id === track.id) ? old : [toQueueTrack(track), ...old]);
    const controller = new AbortController(); controllerRef.current = controller;
    setLoading(true);
    try {
      const url = await resolveStream(track, controller.signal);
      if (controller.signal.aborted) return;
      const player = playerRef.current;
      if (!player) throw new Error("Audio player is not ready. Tap Play to retry.");
      player.replace({ uri: url });
      player.loop = loopRef.current;
      loadedTrack.current = track.id; setLoadedId(track.id);
      pendingPlay.current = { generation: requestGeneration, retried: false };
      if (Platform.OS !== "web") {
        const coverUrl = typeof track.artwork === "object" ? track.artwork.uri : undefined;
        try {
          player.setActiveForLockScreen(true, {
            title: track.title, artist: track.artist,
            ...(coverUrl ? { artworkUrl: coverUrl } : {}),
          });
          publishedMetadata.current = JSON.stringify([track.id, track.title, track.artist, coverUrl]);
        } catch (e) { console.warn("Lock screen controls unavailable", e); }
      }
      player.play();
    } catch (e) {
      if (!controller.signal.aborted) { loadedTrack.current = null; setLoadedId(null); pendingPlay.current = null; playRequested.current = false; setError(e instanceof Error ? e.message : "Unable to play this song"); }
    } finally { if (!controller.signal.aborted) setLoading(false); }
  }, [pausePlayback, stopVideo, isShuffle]);
  const playTrack = useCallback((track: Track, nextQueue?: Track[]) => { void start(track, nextQueue); }, [start]);
  const toggleShuffle = useCallback(() => {
    setShuffleOrder(isShuffle ? [] : shuffleIds(queue, currentTrack.id));
    setShuffle(!isShuffle);
  }, [queue, currentTrack.id, isShuffle]);
  const restartLoaded = useCallback((track: Track) => {
    const player = playerRef.current;
    if (!player || loadedTrack.current !== track.id) { void start(track); return; }
    const currentGeneration = generation.current;
    playRequested.current = true;
    pendingPlay.current = null;
    finishArmed.current = false;
    void player.seekTo(0).then(() => {
      if (generation.current === currentGeneration && loadedTrack.current === track.id && playRequested.current) player.play();
    }).catch(() => {
      if (generation.current === currentGeneration && playRequested.current) void start(track);
    });
  }, [start]);
  const nextTrack = useCallback(() => {
    const next = nextItem(playOrder, currentTrack.id, repeatMode);
    if (!next) return;
    if (next.id === currentTrack.id) restartLoaded(currentTrack);
    else void start(next);
  }, [playOrder, currentTrack, repeatMode, restartLoaded, start]);
  const prevTrack = useCallback(() => {
    if (status.currentTime > 3 && loadedTrack.current === currentTrack.id) { void playerRef.current?.seekTo(0); return; }
    const previous = previousItem(playOrder, currentTrack.id, repeatMode);
    if (previous) void start(previous);
    else if (loadedTrack.current === currentTrack.id) void playerRef.current?.seekTo(0);
  }, [playOrder, currentTrack.id, status.currentTime, repeatMode, start]);
  const togglePlayPause = useCallback(() => {
    if (!hasTrack || isLoading) return;
    if (status.playing && loadedTrack.current === currentTrack.id && !status.error && !playbackError) { pausePlayback(); return; }
    if (loadedTrack.current !== currentTrack.id || status.error || playbackError) { void start(currentTrack); return; }
    const player = playerRef.current;
    if (!player) return;
    stopVideo();
    if (status.finished || (status.duration > 0 && status.currentTime >= status.duration - 0.2)) {
      restartLoaded(currentTrack);
    } else {
      playRequested.current = true;
      pendingPlay.current = { generation: generation.current, retried: false };
      player.play();
    }
  }, [hasTrack, isLoading, status, playbackError, currentTrack, start, pausePlayback, stopVideo, restartLoaded]);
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
    if (!completion || completion.generation !== generation.current || completion.id !== currentTrack.id ||
        loadedTrack.current !== currentTrack.id) return;
    if (isLoading) return;
    setCompletion(null);
    if (sleepTimer === "Track" || (deadline.current !== null && Date.now() >= deadline.current)) {
      pausePlayback(); deadline.current = null; setSleep("Off"); return;
    }
    if (nativeLoop) {
      // Some devices emit an ended event even with native repeat enabled.
      const player = playerRef.current;
      if (player && playRequested.current && !player.playing &&
          (!player.duration || player.currentTime >= player.duration - 0.5 || player.currentTime < 0.2)) {
        restartLoaded(currentTrack);
      }
      return;
    }
    const next = nextItem(playOrder, currentTrack.id, repeatMode, true);
    if (!next) return;
    if (next.id === currentTrack.id) restartLoaded(currentTrack);
    else void start(next);
  }, [completion, isLoading, currentTrack, sleepTimer, pausePlayback, nativeLoop, playOrder, repeatMode, restartLoaded, start]);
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
    if (isShuffle) setShuffleOrder((old) => {
      const ids = orderedQueue(queue, old, true).map((item) => item.id).filter((id) => id !== track.id);
      ids.splice(ids.indexOf(currentTrack.id) + 1, 0, track.id);
      return ids;
    });
  }, [currentTrack.id, isShuffle, queue]);
  const addToQueue = useCallback((track: Track) => {
    if (isAudioTrack(track)) setQueue((old) => old.some((t) => t.id === track.id) ? old : [...old, toQueueTrack(track)]);
  }, []);
  const removeFromQueue = useCallback((id: string) => {
    if (id !== currentTrack.id) setQueue((old) => old.filter((t) => t.id !== id));
  }, [currentTrack.id]);
  const discardTrack = useCallback((id: string) => {
    setQueue((old) => old.filter((t) => t.id !== id));
    if (currentTrack.id !== id) return;
    pausePlayback();
    try {
      playerRef.current?.replace(null);
      if (Platform.OS !== "web") playerRef.current?.setActiveForLockScreen(false);
    } catch { /* source might already be released */ }
    loadedTrack.current = null; setLoadedId(null); recordedTrack.current = null;
    publishedMetadata.current = null;
    generation.current += 1; finishArmed.current = false; pendingPlay.current = null; setCompletion(null);
    setStatus(EMPTY_STATUS); setCurrentTrack(EMPTY_TRACK); setError(null);
  }, [currentTrack.id, pausePlayback]);
  const sourceActive = loadedId === currentTrack.id;
  const durationSeconds = sourceActive && status.duration > 0 ? status.duration : currentTrack.durationSeconds;
  const elapsedSeconds = sourceActive ? status.currentTime : 0;
  const value = useMemo<PlayerContextValue>(() => ({
    queue: playOrder, currentTrack, hasTrack, isPlaying: sourceActive && status.playing, isLoading: isLoading || (sourceActive && status.buffering && !status.error && !playbackError),
    playbackError: playbackError ?? (sourceActive ? status.error : null), progress: durationSeconds > 0 ? Math.max(0, Math.min(1, elapsedSeconds / durationSeconds)) : 0,
    elapsedSeconds, durationSeconds, isShuffle, repeatMode, sleepTimer, isCurrentFavorite: favorites.some((t) => t.id === currentTrack.id),
    playTrack, togglePlayPause, pausePlayback, nextTrack, prevTrack, seekToRatio, toggleShuffle,
    cycleRepeatMode: () => setRepeat(nextRepeat),
    toggleFavorite: () => saveFavorite(currentTrack), setSleepTimer, playNext, addToQueue, removeFromQueue, discardTrack,
  }), [playOrder, currentTrack, hasTrack, sourceActive, status, isLoading, playbackError, durationSeconds, elapsedSeconds, isShuffle, repeatMode,
    sleepTimer, favorites, playTrack, togglePlayPause, pausePlayback, nextTrack, prevTrack, seekToRatio, toggleShuffle, saveFavorite, setSleepTimer, playNext, addToQueue, removeFromQueue, discardTrack]);
  const libraryCommandRef = useRef({ playTrack, discardTrack });
  useCommandLayoutEffect(() => {
    libraryCommandRef.current = { playTrack, discardTrack };
  }, [playTrack, discardTrack]);
  // Consumers of Commands do not subscribe to changing playback callbacks.
  const commands = useMemo(() => ({
    playTrack: (...args: Parameters<typeof playTrack>) => libraryCommandRef.current.playTrack(...args),
    discardTrack: (...args: Parameters<typeof discardTrack>) => libraryCommandRef.current.discardTrack(...args),
  }), []);
  return <Commands.Provider value={commands}><PlayerContext.Provider value={value}>{(Platform.OS !== "web" || client) && <AudioBridge playerRef={playerRef} onStatus={onStatus} loop={nativeLoop} />}{children}</PlayerContext.Provider></Commands.Provider>;
}
export function usePlayer() { const value = useContext(PlayerContext); if (!value) throw new Error("PlayerProvider required"); return value; }
