import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { z } from "zod";
import { TrackSchema, type Track } from "@/data/home";
import { colors } from "@/theme/tokens";

const KEY = "vesper.library.v1";
const SavedTrack = TrackSchema.refine((t) => Boolean(t.providerId) && (t.provider === "audius" || t.provider === "jamendo"));
const PlaylistSchema = z.object({
  id: z.string().min(1), name: z.string().min(1).max(80), tracks: z.array(SavedTrack).max(500),
});
const LibrarySchema = z.object({
  version: z.literal(1), recent: z.array(SavedTrack).max(50),
  favorites: z.array(SavedTrack).max(500), playlists: z.array(PlaylistSchema).max(100),
  searches: z.array(z.string().min(1).max(200)).max(20),
});
type LibraryData = z.infer<typeof LibrarySchema>;
export type Playlist = z.infer<typeof PlaylistSchema>;
const empty: LibraryData = { version: 1, recent: [], favorites: [], playlists: [], searches: [] };
const addUnique = (tracks: Track[], track: Track, max: number) =>
  [track, ...tracks.filter((t) => t.id !== track.id)].slice(0, max);
export const isAudioTrack = (track: Track) => SavedTrack.safeParse(track).success;
type LibraryValue = LibraryData & {
  storageError: string | null;
  recordPlayed: (track: Track) => void;
  toggleFavorite: (track: Track) => void;
  createPlaylist: (name: string, firstTrack?: Track) => void;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addToPlaylist: (id: string, track: Track) => void;
  removeFromPlaylist: (id: string, trackId: string) => void;
  recordSearch: (query: string) => void;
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

  const recordPlayed = useCallback((track: Track) => {
    if (isAudioTrack(track)) setData((s) => ({ ...s, recent: addUnique(s.recent, track, 50) }));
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
  }, []);
  const renamePlaylist = useCallback((id: string, name: string) => {
    const clean = name.trim().slice(0, 80);
    if (clean) setData((s) => ({ ...s, playlists: s.playlists.map((p) => p.id === id ? { ...p, name: clean } : p) }));
  }, []);
  const deletePlaylist = useCallback((id: string) => {
    setData((s) => ({ ...s, playlists: s.playlists.filter((p) => p.id !== id) }));
  }, []);
  const addToPlaylist = useCallback((id: string, track: Track) => {
    if (!isAudioTrack(track)) return;
    setData((s) => ({ ...s, playlists: s.playlists.map((p) =>
      p.id !== id || p.tracks.some((t) => t.id === track.id) || p.tracks.length >= 500 ? p : { ...p, tracks: [...p.tracks, track] }) }));
  }, []);
  const removeFromPlaylist = useCallback((id: string, trackId: string) => {
    setData((s) => ({ ...s, playlists: s.playlists.map((p) => p.id === id ? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId) } : p) }));
  }, []);
  const recordSearch = useCallback((query: string) => {
    const clean = query.trim().slice(0, 200);
    if (clean) setData((s) => ({ ...s, searches: [clean, ...s.searches.filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 20) }));
  }, []);
  const removeSearch = useCallback((query: string) => setData((s) => ({ ...s, searches: s.searches.filter((q) => q !== query) })), []);
  const clearSearches = useCallback(() => setData((s) => ({ ...s, searches: [] })), []);
  const clearHistory = useCallback(() => setData((s) => ({ ...s, recent: [] })), []);
  const value = useMemo(() => ({ ...data, storageError, recordPlayed, toggleFavorite, createPlaylist, renamePlaylist, deletePlaylist, addToPlaylist,
    removeFromPlaylist, recordSearch, removeSearch, clearSearches, clearHistory }), [data, storageError, recordPlayed, toggleFavorite, createPlaylist,
    renamePlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist, recordSearch, removeSearch, clearSearches, clearHistory]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", gap: 12 }}>
    <ActivityIndicator color={colors.primary} /><Text style={{ color: colors.onSurface }}>Opening your library…</Text></View>;
  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}
export function useLibrary() {
  const context = useContext(LibraryContext);
  if (!context) throw new Error("useLibrary requires LibraryProvider");
  return context;
}
