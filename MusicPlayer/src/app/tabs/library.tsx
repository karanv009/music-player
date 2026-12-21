import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Action, TrackActionsSheet, TrackRow } from "@/components/TrackActionsSheet";
import { CategoryFilterBar } from "@/components/home/CategoryFilterBar";
import { useLibrary } from "@/context/LibraryContext";
import { usePlayer } from "@/context/PlayerContext";
import type { Track } from "@/data/home";
import { colors, radii, typography } from "@/theme/tokens";
const categories = [{ id: "playlists", label: "Playlists" }, { id: "favorites", label: "Favorites" }, { id: "recent", label: "Recently played" }];

export default function LibraryScreen() {
  const { playlistId } = useLocalSearchParams<{ playlistId?: string }>();
  const lib = useLibrary();
  const { playTrack } = usePlayer();
  const [tab, setTab] = useState("playlists");
  const [name, setName] = useState("");
  const [options, setOptions] = useState<Track | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const selected = lib.playlists.find((p) => p.id === playlistId);
  const closePlaylist = () => { router.setParams({ playlistId: "" }); setName(""); setRenaming(false); setConfirmDelete(false); };
  const tracks = selected ? selected.tracks : tab === "favorites" ? lib.favorites : lib.recent;
  return <SafeAreaView style={styles.root} edges={["top"]}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.heading}>Your library</Text>
      {lib.storageError && <Text style={styles.error}>{lib.storageError}</Text>}
      {!selected && <CategoryFilterBar categories={categories} selectedId={tab} onSelect={setTab} />}
      {selected || tab !== "playlists" ? <>
        {selected && <>
          <Action icon="arrow-back" label="All playlists" onPress={closePlaylist} />
          <Text style={styles.heading}>{selected.name}</Text>
          <Text style={styles.caption}>{tracks.length} songs</Text>
          <Action icon="play" label="Play playlist" disabled={!tracks.length} onPress={() => playTrack(tracks[0], tracks)} />
          <Action icon="pencil" label="Rename playlist" onPress={() => { setName(selected.name); setRenaming(!renaming); }} />
          {renaming && <><TextInput style={styles.input} value={name} onChangeText={setName} maxLength={80} /><Action label="Save name" disabled={!name.trim()} onPress={() => { lib.renamePlaylist(selected.id, name); setRenaming(false); setName(""); }} /></>}
          {confirmDelete ? <><Text style={styles.error}>Delete this playlist? The songs themselves will not be deleted.</Text><Action label="Confirm deletion" onPress={() => { lib.deletePlaylist(selected.id); closePlaylist(); }} /><Action label="Cancel" onPress={() => setConfirmDelete(false)} /></> :
          <Action icon="trash-outline" label="Delete playlist" onPress={() => setConfirmDelete(true)} />}
        </>}
        {!tracks.length && <Text style={styles.caption}>{selected ? "Use a song's options menu to add it here." : tab === "favorites" ? "Save songs using the heart button." : "Songs you play will appear here."}</Text>}
        {tracks.map((track) => <TrackRow key={track.id} track={track} onPress={() => playTrack(track, tracks)} onMore={() => setOptions(track)}
          onRemove={selected ? () => lib.removeFromPlaylist(selected.id, track.id) : tab === "favorites" ? () => lib.toggleFavorite(track) : undefined} />)}
        {(!tracks.length || selected) && <Action icon="search" label="Find music" onPress={() => router.push("/tabs/search")} />}
      </> : <>
        <TextInput placeholder="Playlist name" placeholderTextColor={colors.onSurfaceVariant} style={styles.input} value={name} onChangeText={setName} maxLength={80} />
        <Action icon="add" label="Create playlist" disabled={!name.trim() || lib.playlists.length >= 100} onPress={() => { lib.createPlaylist(name); setName(""); }} />
        {!lib.playlists.length && <Text style={styles.caption}>No playlists yet.</Text>}
        {lib.playlists.map((p) => <Action key={p.id} icon="albums-outline" label={p.name + " · " + p.tracks.length + " songs"} onPress={() => { setName(""); setRenaming(false); setConfirmDelete(false); router.setParams({ playlistId: p.id }); }} />)}
      </>}
      <View style={{ height: 20 }} />
    </ScrollView>
    <TrackActionsSheet track={options} onClose={() => setOptions(null)} />
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  content: { padding: 16, gap: 12, paddingBottom: 180 },
  heading: { ...typography.headlineLg, color: colors.onSurface },
  caption: { ...typography.bodyMd, color: colors.onSurfaceVariant },
  input: { padding: 14, backgroundColor: colors.surfaceContainer, borderRadius: radii.md, color: colors.onSurface, borderColor: colors.outlineVariant, borderWidth: 1 },
  error: { color: colors.primary },
});
