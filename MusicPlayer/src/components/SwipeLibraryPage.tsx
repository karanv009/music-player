import { useRef, useState } from "react";
import { z } from "zod";
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Action, TrackActionsSheet } from "@/components/TrackActionsSheet";
import { LibraryTrackRow } from "@/components/LibraryTrackRow";
import { useLibrary } from "@/context/LibraryContext";
import { useLibraryCommands } from "@/context/PlayerContext";
import { MAX_DOWNLOADS, isDeviceAudio } from "@/data/localMedia";
import { deleteLocalMedia, pickLocalMedia, supportsLocalMedia } from "@/services/localMedia";
import { requestDeviceAudioAccess, supportsDeviceAudio } from "@/services/deviceAudio";
import type { Track } from "@/data/home";
import { colors, radii, typography } from "@/theme/tokens";
const LibrarySection = z.enum(["downloads", "playlists", "favorites", "recent"]);
type PageProps = {
  tab: z.infer<typeof LibrarySection>;
  playlistId?: string;
  openPlaylist: (id?: string) => void;
};
export default function LibraryPage({tab,playlistId,openPlaylist}: PageProps) {
  const lib = useLibrary();
  const player = useLibraryCommands();
  const { playTrack } = player;
  // Route params, rather than stale component state, are the single source of truth.
  const [name, setName] = useState("");
  const [options, setOptions] = useState<Track | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const operation = useRef(false);
  const importFiles = async () => {
    if (operation.current || lib.storageError) return;
    operation.current = true; setBusy(true); setNotice("");
    try {
      const result = await pickLocalMedia(MAX_DOWNLOADS - lib.manualDownloadCount);
      if (result.canceled) return;
      lib.addDownloads(result.tracks);
      setNotice([result.tracks.length + " file(s) imported.", ...result.errors.slice(0, 3),
        ...(result.errors.length > 3 ? [String(result.errors.length - 3) + " more file(s) could not be imported."] : [])].join("\n"));
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not import files.");
    } finally { operation.current = false; setBusy(false); }
  };
  const enableAutoDetect = async () => {
    if (operation.current || lib.storageError) return;
    operation.current = true; setBusy(true); setNotice("");
    try {
      if (await requestDeviceAudioAccess()) {
        if (lib.autoDetect) lib.refreshDeviceAudio();
        else lib.setAutoDetect(true);
      }
      else setNotice("Audio access was not granted. You can allow Music and audio in Android Settings.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not request audio access.");
    } finally { operation.current = false; setBusy(false); }
  };
  
  // LibraryProvider already scans at startup, on foreground and periodically.

  const removeFile = (track: Track) => {
    if (operation.current || lib.storageError) return;
    const device = isDeviceAudio(track.id, track.providerId);
    Alert.alert("Remove from Downloads?", device
      ? "This hides the audio from MusicPlayer and removes it from saved lists. Your original file will not be deleted."
      : "Only MusicPlayer’s copy will be deleted. The original file stays on your device. This also removes the track from your saved playlists and history.", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => {
        if (operation.current) return;
        operation.current = true; setBusy(true); setNotice("");
        player.discardTrack(track.id);
        void deleteLocalMedia(track).then(() => lib.removeDownload(track.id))
          .catch((e) => setNotice(e instanceof Error ? e.message : "Could not remove file."))
          .finally(() => { operation.current = false; setBusy(false); });
      } },
    ]);
  };
  const selected = lib.playlists.find((p) => p.id === playlistId);
  const closePlaylist = () => { openPlaylist(); setName(""); setRenaming(false); setConfirmDelete(false); };
  const tracks = selected ? selected.tracks : tab === "favorites" ? lib.favorites : tab === "downloads" ? lib.downloads : lib.recent;
  // Song removal is available from the overflow menu.
  const removeFromLibraryMenu = options && (selected || tab !== "favorites")
    ? (selected ? () => lib.removeFromPlaylist(selected.id, options.id) : tab === "favorites" ? () => lib.toggleFavorite(options) : tab === "downloads" && supportsLocalMedia && !busy ? () => removeFile(options) : undefined)
    : undefined;
  const libraryRemoval = options && removeFromLibraryMenu
    ? { label: selected ? "Remove from playlist" : isDeviceAudio(options.id, options.providerId) ? "Hide from Downloads" : "Remove from Downloads", onPress: removeFromLibraryMenu }
    : undefined;
  return <View style={styles.root}>
    <FlatList<Track> contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
      key={selected?.id ?? tab} data={selected || tab !== "playlists" ? tracks : []}
      initialNumToRender={9} maxToRenderPerBatch={4} updateCellsBatchingPeriod={40} windowSize={5}
      keyExtractor={(track) => track.id}
      renderItem={({ item: track }) => <LibraryTrackRow key={track.id} track={track} onPress={() => { if (!busy) playTrack(track, tracks); }} onMore={() => { if (!busy) setOptions(track); }} />}
      ListHeaderComponent={<View style={{ gap: 12 }}>

      {lib.storageError && <Text style={styles.error}>{lib.storageError}</Text>}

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
        {!selected && tab === "downloads" && supportsDeviceAudio && lib.autoDetect && <>
          <Action icon="refresh" label={lib.detectingAudio ? "Checking device audio…" : "Refresh device audio"}
            disabled={busy || lib.detectingAudio || !!lib.storageError}
            onPress={() => { if (lib.deviceAudioError) void enableAutoDetect(); else lib.refreshDeviceAudio(); }} />
          {!!lib.deviceAudioError && <Text style={styles.error}>{lib.deviceAudioError}</Text>}
        </>}
        {!tracks.length && <Text style={styles.caption}>{selected ? "Use a song's options menu to add it here." : tab === "favorites" ? "Save songs using the heart button." : tab === "downloads" ? "No audio found yet." : "Songs you play will appear here."}</Text>}
      </> : <>
        <TextInput placeholder="Playlist name" placeholderTextColor={colors.onSurfaceVariant} style={styles.input} value={name} onChangeText={setName} maxLength={80} />
        <Action icon="add" label="Create playlist" disabled={!name.trim() || lib.playlists.length >= 100} onPress={() => { lib.createPlaylist(name); setName(""); }} />
        {!lib.playlists.length && <Text style={styles.caption}>No playlists yet.</Text>}
        {lib.playlists.map((p) => <Action key={p.id} icon="albums-outline" label={p.name + " · " + p.tracks.length + " songs"} onPress={() => { setName(""); setRenaming(false); setConfirmDelete(false); openPlaylist(p.id); }} />)}
      </>}
      </View>}
      ListFooterComponent={selected || tab !== "playlists" ? <View style={{ gap: 12 }}>
        {!selected && tab === "downloads" && <>
          {supportsDeviceAudio && lib.autoDetect && !!lib.hiddenDeviceIds.length &&
            <Action icon="eye-outline" label="Restore hidden audio" disabled={busy} onPress={lib.restoreHiddenDeviceAudio} />}
          {supportsDeviceAudio && (lib.autoDetect
            ? <Action icon="pause" label="Turn off auto-detection" disabled={busy} onPress={() => lib.setAutoDetect(false)} />
            : <Action icon="musical-notes-outline" label="Turn on auto-detection" disabled={busy || !!lib.storageError} onPress={() => { void enableAutoDetect(); }} />)}
          <Action icon="folder-open-outline" label="Import from device" disabled={!supportsLocalMedia || busy || !!lib.storageError || lib.manualDownloadCount >= MAX_DOWNLOADS}
            onPress={() => { void importFiles(); }} />
          {!supportsLocalMedia && <Text style={styles.caption}>Offline imports are available on your installed mobile app.</Text>}
          {busy && <ActivityIndicator color={colors.primary} />}
          {!!notice && <Text accessibilityLiveRegion="polite" style={styles.caption}>{notice}</Text>}
        </>}
        {(selected || (!tracks.length && tab !== "downloads")) && <Action icon="search" label="Find music" onPress={() => router.push("/tabs/search")} />}
      </View> : undefined}
    />
    {options ? <TrackActionsSheet track={options} onClose={() => setOptions(null)} removalAction={libraryRemoval} /> : null}
  </View>;
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  content: { padding: 16, gap: 12, paddingBottom: 128 },
  heading: { ...typography.headlineLg, color: colors.onSurface },
  caption: { ...typography.bodyMd, color: colors.onSurfaceVariant },
  input: { padding: 14, backgroundColor: colors.surfaceContainer, borderRadius: radii.md, color: colors.onSurface, borderColor: colors.outlineVariant, borderWidth: 1 },
  error: { color: colors.primary },
});
