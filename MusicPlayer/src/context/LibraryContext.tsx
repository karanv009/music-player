import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, AppState, Text, View } from "react-native";
import { z } from "zod";
import { MAX_DOWNLOADS, isLocalTrackId, isDeviceAudio, LocalFileId } from "@/data/localMedia";
import { TrackSchema, type Track } from "@/data/home";
import { scanDeviceAudio, supportsDeviceAudio } from "@/services/deviceAudio";
import { localArtwork } from "@/services/localArtwork";
import { resolveLocalMedia } from "@/services/localMedia";
import { sourceArtworkFor, saveMatchedArtwork } from "@/services/sourceArtwork";
import { searchMusic } from "@/services/musicApi";
import { matchSearchArtwork } from "@/utils/sourceArtworkMatch";
import { refreshTrackList } from "@/utils/trackArtwork";
import { colors } from "@/theme/tokens";

const KEY = "vesper.library.v1";
const LocalTrack = TrackSchema.refine((t) => t.provider === "local" && isLocalTrackId(t.id, t.providerId));
const SavedTrack = TrackSchema.refine((t) => Boolean(t.providerId) && (
  t.provider === "audius" || t.provider === "jamendo" || LocalTrack.safeParse(t).success
));
const PlaylistSchema = z.object({
  id: z.string().min(1), name: z.string().min(1).max(80), tracks: z.array(SavedTrack).max(500),
});
const LibrarySchema = z.object({
  version: z.literal(1), recent: z.array(SavedTrack).max(50),
  favorites: z.array(SavedTrack).max(500), playlists: z.array(PlaylistSchema).max(100),
  searchCovers: z.array(z.object({ query: z.string(), uri: z.string().url() })).max(20).optional(),
  searches: z.array(z.string().min(1).max(200)).max(20),
  downloads: z.array(LocalTrack.refine((t) => LocalFileId.safeParse(t.providerId).success)).max(MAX_DOWNLOADS).default([]),
  autoDetect: z.boolean().default(supportsDeviceAudio),
  hiddenDeviceIds: z.array(z.string().min(1).max(512)).max(5000).default([]),
});
type LibraryData = z.infer<typeof LibrarySchema>;
export type Playlist = z.infer<typeof PlaylistSchema>;
const empty: LibraryData = { version: 1, recent: [], favorites: [], playlists: [], searches: [], downloads: [], autoDetect: supportsDeviceAudio, hiddenDeviceIds: [] };
function updateSavedArtwork(data: LibraryData, tracks: Track[]): LibraryData {
  const latest = new Map(tracks.map((track) => [track.id, track]));
  const recent = refreshTrackList(data.recent, latest);
  const favorites = refreshTrackList(data.favorites, latest);
  const downloads = refreshTrackList(data.downloads, latest);
  let changed = false;
  const playlists = data.playlists.map((playlist) => {
    const updated = refreshTrackList(playlist.tracks, latest);
    if (updated === playlist.tracks) return playlist;
    changed = true;
    return { ...playlist, tracks: updated };
  });
  if (recent === data.recent && favorites === data.favorites && downloads === data.downloads && !changed) return data;
  return { ...data, recent, favorites, downloads, playlists: changed ? playlists : data.playlists };
}
const addUnique = (tracks: Track[], track: Track, max: number) =>
  [track, ...tracks.filter((t) => t.id !== track.id)].slice(0, max);
export const isAudioTrack = (track: Track) => SavedTrack.safeParse(track).success;
type LibraryValue = LibraryData & {
  storageError: string | null;
  manualDownloadCount: number;
  detectingAudio: boolean;
  deviceAudioError: string | null;
  setAutoDetect: (enabled: boolean) => void;
  refreshDeviceAudio: () => void;
  restoreHiddenDeviceAudio: () => void;
  addDownloads: (tracks: Track[]) => void;
  removeDownload: (id: string) => void;
  recordPlayed: (track: Track) => void;
  findTrackArtwork: (track: Track) => Promise<boolean>;
  toggleFavorite: (track: Track) => void;
  createPlaylist: (name: string, firstTrack?: Track) => string | undefined;
  appendPlaylistSongs: (id: string, items: Track[]) => void;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addToPlaylist: (id: string, track: Track) => void;
  removeFromPlaylist: (id: string, trackId: string) => void;
  recordSearch: (query: string, track?: Track) => void;
  removeSearch: (query: string) => void;
  clearSearches: () => void;
  clearHistory: () => void;
};
const LibraryContext = createContext<LibraryValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<LibraryData>(empty);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const writes = useRef(Promise.resolve());
  const [deviceTracks, setDeviceTracks] = useState<Track[]>([]);
  const [detectingAudio, setDetectingAudio] = useState(false);
  const [deviceAudioError, setDeviceAudioError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshDeviceAudio = useCallback(() => setRefreshKey((n) => n + 1), []);
  const restoreHiddenDeviceAudio = useCallback(() => setData((s) => ({ ...s, hiddenDeviceIds: [] })), []);
  const setAutoDetect = useCallback((enabled: boolean) => {
    setData((s) => ({ ...s, autoDetect: enabled }));
  }, []);
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(KEY).then((raw) => {
      if (!active || raw === null) return;
      const parsed = LibrarySchema.safeParse(JSON.parse(raw));
      if (parsed.success) setData(parsed.data);
      else setStorageError("Saved library could not be read. A new library was opened.");
    }).catch(() => {
      if (active) setStorageError("Device storage is unavailable. Your changes may not be saved.");
    }).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!ready || storageError) return;
    writes.current = writes.current.catch(() => {}).then(() => AsyncStorage.setItem(KEY, JSON.stringify(data))).catch(() => {
      setStorageError("Could not save your library to this device.");
    });
  }, [ready, data, storageError]);

  const publishDeviceTracks = useCallback((tracks: Track[]) => {
    setDeviceTracks(previous => {
      const old = new Map(previous.map(t => [t.id, t]));
      const next = tracks.map(t => {
        const prev = old.get(t.id);
        if (!prev || prev.title !== t.title || prev.duration !== t.duration) return t;
        if (typeof t.artwork === "number" || (typeof prev.artwork === "object" && prev.artwork.uri === t.artwork.uri)) return prev;
        return t;
      });
      return next.length === previous.length && next.every((t, i) => t === previous[i]) ? previous : next;
    });
  }, []);
  useEffect(() => {
    if (!ready || storageError || !supportsDeviceAudio || !data.autoDetect) {
      setDeviceTracks([]);
      setDetectingAudio(false);
      setDeviceAudioError(null);
      return;
    }
    let disposed = false;
    let scanning = false;
    const scan = async (silent = false) => {
      if (disposed || scanning || AppState.currentState === "background" || AppState.currentState === "inactive") return;
      scanning = true;
      if (!silent) setDetectingAudio(true);
      try {
        const tracks = await scanDeviceAudio((batch) => {
          if (disposed) return;
          publishDeviceTracks(batch);
        }, () => !disposed && AppState.currentState !== "background" && AppState.currentState !== "inactive");
        if (!disposed) {
          // A scan interrupted by backgrounding must not replace existing cover art.
          if (AppState.currentState === "background" || AppState.currentState === "inactive") return;
          publishDeviceTracks(tracks);
          setData((old) => updateSavedArtwork(old, tracks));
          setDeviceAudioError(null);
        }
      } catch (error) {
        if (!disposed) {
          setDeviceTracks([]);
          setDeviceAudioError(error instanceof Error ? error.message : "Could not read device audio.");
        }
      } finally {
        scanning = false;
        if (!disposed) setDetectingAudio(false);
      }
    };
    void scan();
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") void scan(); });
    const timer = setInterval(() => { void scan(true); }, 30000);
    return () => { disposed = true; sub.remove(); clearInterval(timer); };
  }, [ready, storageError, data.autoDetect, refreshKey, publishDeviceTracks]);

  // Upgrade older private imports too; preserve their IDs and library membership.
  useEffect(() => {
    if (!ready || storageError || !data.downloads.length) return;
    let disposed = false;
    void (async () => {
      const updated: Track[] = [];
      for (let i = 0; i < data.downloads.length && !disposed; i += 6) {
        await Promise.all(data.downloads.slice(i, i + 6).map(async (track) => {
          try {
            const artwork = await localArtwork(resolveLocalMedia(track)) ?? await sourceArtworkFor(track);
            if (artwork) updated.push({ ...track, artwork });
          } catch { /* missing file; keep the existing track */ }
        }));
      }
      if (!disposed && updated.length) setData((old) => updateSavedArtwork(old, updated));
    })();
    return () => { disposed = true; };
  }, [ready, storageError, data.downloads]);

  const downloads = useMemo(() => {
    const hidden = new Set(data.hiddenDeviceIds);
    return [...deviceTracks.filter((t) => data.autoDetect && !hidden.has(t.id)), ...data.downloads];
  }, [deviceTracks, data.autoDetect, data.hiddenDeviceIds, data.downloads]);

  const addDownloads = useCallback((tracks: Track[]) => {
    setData((s) => {
      const next = new Map(s.downloads.map((t) => [t.id, t]));
      for (const t of tracks) {
        if (next.size < MAX_DOWNLOADS && LocalTrack.safeParse(t).success && LocalFileId.safeParse(t.providerId).success) next.set(t.id, t);
      }
      return { ...s, downloads: [...next.values()] };
    });
  }, []);
  const removeDownload = useCallback((id: string) => {
    setData((s) => {
      const device = isDeviceAudio(id, id.slice("local:".length));
      if (!device && !s.downloads.some((t) => t.id === id)) return s;
      return { ...s, downloads: s.downloads.filter((t) => t.id !== id),
        hiddenDeviceIds: device ? [id, ...s.hiddenDeviceIds.filter((item) => item !== id)].slice(0, 5000) : s.hiddenDeviceIds,
        recent: s.recent.filter((t) => t.id !== id),
        favorites: s.favorites.filter((t) => t.id !== id),
        playlists: s.playlists.map((p) => ({ ...p, tracks: p.tracks.filter((t) => t.id !== id) })),
      };
    });
  }, []);

  const recordPlayed = useCallback((track: Track) => {
    if (isAudioTrack(track)) setData((s) => {
      // Never replace a real saved cover with an old numeric placeholder.
      const old = [...s.downloads, ...s.recent, ...s.favorites].find((item) => item.id === track.id && typeof item.artwork === "object");
      const saved = typeof track.artwork === "number" && old ? { ...track, artwork: old.artwork } : track;
      return { ...s, recent: addUnique(s.recent, saved, 50) };
    });
  }, []);
  const findTrackArtwork = useCallback(async (track: Track): Promise<boolean> => {
    if (track.provider !== "local") return false;
    // Only the explicit menu action may send this track's title to the music API.
    // Prefer local data, then a unique exact-title and duration match.
    const local = await localArtwork(resolveLocalMedia(track)) ?? await sourceArtworkFor(track);
    const artwork = local ?? matchSearchArtwork(track, (await searchMusic(track.title)).tracks);
    if (!artwork) return false;
    if (/^https:\/\//i.test(artwork.uri)) await saveMatchedArtwork(track, artwork);
    const updated = { ...track, artwork };
    setDeviceTracks((old) => refreshTrackList(old, new Map([[track.id, updated]])));
    setData((old) => updateSavedArtwork(old, [updated]));
    return true;
  }, []);
  const toggleFavorite = useCallback((track: Track) => {
    if (!isAudioTrack(track)) return;
    setData((s) => ({ ...s, favorites: s.favorites.some((t) => t.id === track.id)
      ? s.favorites.filter((t) => t.id !== track.id) : addUnique(s.favorites, track, 500) }));
  }, []);
  const createPlaylist = useCallback((name: string, firstTrack?: Track) => {
    const clean = name.trim().slice(0, 80);
    if (!clean) return;
    const id = `playlist-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    setData((s) => s.playlists.length >= 100 ? s : ({
      ...s, playlists: [...s.playlists, { id, name: clean, tracks: firstTrack && isAudioTrack(firstTrack) ? [firstTrack] : [] }],
    }));
    return id;
  }, []);
  const renamePlaylist = useCallback((id: string, name: string) => {
    const clean = name.trim().slice(0, 80);
    if (clean) setData((s) => ({ ...s, playlists: s.playlists.map((p) => p.id === id ? { ...p, name: clean } : p) }));
  }, []);
  const deletePlaylist = useCallback((id: string) => {
    setData((s) => ({ ...s, playlists: s.playlists.filter((p) => p.id !== id) }));
  }, []);
  const appendPlaylistSongs = useCallback((id: string, items: Track[]) => {
    const valid = items.filter(isAudioTrack);
    // Duplicate or empty submissions should not cause a library write.
    if (!valid.length) return;
    setData(s => {
      let changed = false;
      const playlists = s.playlists.map(p => {
        if (p.id !== id) return p;
        const ids = new Set(p.tracks.map(t => t.id));
        const tracks = p.tracks.slice();
        for (const t of valid) {
          if (tracks.length >= 500) break;
          if (!ids.has(t.id)) { ids.add(t.id); tracks.push(t); }
        }
        if (tracks.length === p.tracks.length) return p;
        changed = true;
        return { ...p, tracks };
      });
      return changed ? { ...s, playlists } : s;
    });
  }, []);
  const addToPlaylist = useCallback((id: string, track: Track) => {
    if (!isAudioTrack(track)) return;
    setData((s) => ({ ...s, playlists: s.playlists.map((p) =>
      p.id !== id || p.tracks.some((t) => t.id === track.id) || p.tracks.length >= 500 ? p : { ...p, tracks: [...p.tracks, track] }) }));
  }, []);
  const removeFromPlaylist = useCallback((id: string, trackId: string) => {
    setData((s) => ({ ...s, playlists: s.playlists.map((p) => p.id === id ? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId) } : p) }));
  }, []);
  const recordSearch = useCallback((query: string, track?: Track) => {
    const clean = query.trim().slice(0, 200);
    if (!clean) return;
    const uri = track?.provider === "youtube" && track.providerId
      ? "https://i.ytimg.com/vi/" + track.providerId + "/hqdefault.jpg"
      : typeof track?.artwork === "object" ? track.artwork.uri : undefined;
    setData((s) => {
      const searches = [clean, ...s.searches.filter(q => q.toLowerCase() !== clean.toLowerCase())].slice(0, 20);
      const searchCovers = (s.searchCovers ?? []).filter(x => searches.includes(x.query));
      if (uri && /^https:\/\//i.test(uri)) return { ...s, searches, searchCovers: [{query: clean, uri}, ...searchCovers.filter(x => x.query !== clean)] };
      return { ...s, searches, searchCovers };
    });
  }, []);
  const removeSearch = useCallback((query: string) => setData((s) => ({ ...s, searchCovers: s.searchCovers?.filter(x => x.query !== query), searches: s.searches.filter((q) => q !== query) })), []);
  const clearSearches = useCallback(() => setData((s) => ({ ...s, searchCovers: [], searches: [] })), []);
  const clearHistory = useCallback(() => setData((s) => ({ ...s, recent: [] })), []);
  const value = useMemo(() => ({ ...data, downloads, manualDownloadCount: data.downloads.length, detectingAudio, deviceAudioError, setAutoDetect, refreshDeviceAudio, restoreHiddenDeviceAudio, storageError, addDownloads, removeDownload, recordPlayed, findTrackArtwork, toggleFavorite, createPlaylist, renamePlaylist, deletePlaylist, appendPlaylistSongs, addToPlaylist,
    removeFromPlaylist, recordSearch, removeSearch, clearSearches, clearHistory }), [data, downloads, detectingAudio, deviceAudioError, setAutoDetect, refreshDeviceAudio, restoreHiddenDeviceAudio, storageError, addDownloads, removeDownload, recordPlayed, findTrackArtwork, toggleFavorite, createPlaylist,
    renamePlaylist, deletePlaylist, appendPlaylistSongs, addToPlaylist, removeFromPlaylist, recordSearch, removeSearch, clearSearches, clearHistory]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", gap: 12 }}>
    <ActivityIndicator color={colors.primary} /><Text style={{ color: colors.onSurface }}>Opening your library…</Text></View>;
  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}
export function useLibrary() {
  const context = useContext(LibraryContext);
  if (!context) throw new Error("useLibrary requires LibraryProvider");
  return context;
}
