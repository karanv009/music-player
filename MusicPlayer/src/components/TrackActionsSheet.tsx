import { useState } from "react";
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useLibrary, isAudioTrack } from "@/context/LibraryContext";
import { usePlayer } from "@/context/PlayerContext";
import type { Track } from "@/data/home";
import { shareVideoLink } from "@/services/shareVideo";
import { secondsOf } from "@/utils/sourceArtworkMatch";
import { colors, radii, typography } from "@/theme/tokens";

export function openVideo(track: Track) {
  if (track.provider === "youtube" && track.providerId) router.push({ pathname: "/videos", params: { videoId: track.providerId, title: track.title, artist: track.artist } });
}

export function Action({ label, icon, onPress, disabled = false }: {
  label: string; icon?: React.ComponentProps<typeof Ionicons>["name"]; onPress: () => void; disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, disabled && { opacity: 0.45 }]}>
    {icon && <Ionicons name={icon} size={21} color={colors.primary} />}<Text style={styles.actionText}>{label}</Text>
  </Pressable>;
}
export function TrackRow({ track, onPress, onMore, onRemove }: { track: Track; onPress: () => void; onMore?: () => void; onRemove?: () => void }) {
  return <View style={styles.trackRow}>
    <Pressable style={styles.trackMain} onPress={onPress} accessibilityRole="button" accessibilityLabel={track.title}>
      <Image source={track.artwork} style={{ width: 46, height: 46, borderRadius: radii.default }} />
      <View style={{ flex: 1 }}><Text numberOfLines={1} style={styles.actionText}>{track.title}</Text><Text numberOfLines={1} style={styles.muted}>{track.artist} · {track.provider} · {track.duration}</Text></View>
    </Pressable>
    {onMore && <Pressable accessibilityLabel="Song options" onPress={onMore} style={styles.icon}><Ionicons name="ellipsis-vertical" size={20} color={colors.onSurface} /></Pressable>}
    {onRemove && <Pressable accessibilityLabel="Remove song" onPress={onRemove} style={styles.icon}><Ionicons name="close" size={22} color={colors.onSurfaceVariant} /></Pressable>}
  </View>;
}

export function TrackActionsSheet({ track, onClose, removalAction }: {
  track: Track | null;
  onClose: () => void;
  removalAction?: { label: string; onPress: () => void };
}) {
  const library = useLibrary();
  const player = usePlayer();
  const [name, setName] = useState("");
  const [findingArtwork, setFindingArtwork] = useState(false);
  if (!track) return null;
  const close = () => { setName(""); onClose(); };
  const audio = isAudioTrack(track);
  const favorite = library.favorites.some((t) => t.id === track.id);
  return <Modal visible transparent animationType="slide" onRequestClose={close}>
    <View style={styles.overlay}>
      <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Close options" />
      <SafeAreaView edges={["bottom"]} style={styles.sheet}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10, padding: 18 }}>
          <Text numberOfLines={2} style={styles.title}>{track.title}</Text>
          <Text style={styles.muted}>{track.artist}</Text>
          {track.provider === "local" && typeof track.artwork === "number" && <Action
            icon="image-outline" label={findingArtwork ? "Finding artwork…" : "Find matching artwork"}
            disabled={findingArtwork} onPress={() => {
              setFindingArtwork(true);
              void library.findTrackArtwork(track).then((found) => {
                if (found) { close(); Alert.alert("Artwork updated", "The matching cover is now saved in your library."); }
                else Alert.alert("No confident match", "This file has no readable cover and no unique matching source. Keeping the default artwork.");
              }).catch(() => Alert.alert("Could not find artwork", "Check your connection and device audio access."))
                .finally(() => setFindingArtwork(false));
            }} />}
          {audio ? <>
            <Action icon={favorite ? "heart" : "heart-outline"} label={favorite ? "Remove from favorites" : "Add to favorites"} onPress={() => { library.toggleFavorite(track); close(); }} />
            <Action icon="play-skip-forward" label="Play next" onPress={() => { if (!player.hasTrack) player.playTrack(track); else player.playNext(track); close(); }} disabled={player.hasTrack && player.currentTrack.id === track.id} />
            <Action icon="list" label="Add to queue" onPress={() => { if (!player.hasTrack) player.playTrack(track); else player.addToQueue(track); close(); }} disabled={player.queue.some((t) => t.id === track.id)} />
            <Text style={styles.title}>Add to playlist</Text>
            {library.playlists.map((p) => <Action key={p.id} icon="albums-outline" label={p.tracks.some((t) => t.id === track.id) ? p.name + " · added" : p.name} disabled={p.tracks.some((t) => t.id === track.id) || p.tracks.length >= 500} onPress={() => { library.addToPlaylist(p.id, track); close(); }} />)}
            <TextInput placeholder="New playlist name" placeholderTextColor={colors.onSurfaceVariant} value={name} onChangeText={setName} maxLength={80} style={styles.input} />
            <Action icon="add" label="Create playlist and add" disabled={!name.trim() || library.playlists.length >= 100} onPress={() => { library.createPlaylist(name, track); close(); }} />
          </> : <Action icon="logo-youtube" label="Watch in YouTube player" onPress={() => { close(); openVideo(track); }} />}
          {track.provider === "youtube" && <Action icon="share-social-outline" label="Share video link" onPress={() => { void shareVideoLink(track.providerId, { title: track.title, duration: secondsOf(track.duration), artworkUrl: typeof track.artwork === "object" ? track.artwork.uri : undefined }); }} />}
          {removalAction && <Action icon="trash-outline" label={removalAction.label} onPress={() => { close(); removalAction.onPress(); }} />}
          <Action label="Close" onPress={close} />
        </ScrollView>
      </SafeAreaView>
    </View>
  </Modal>;
}
const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "#0009", justifyContent: "flex-end" },
  sheet: { maxHeight: "83%", backgroundColor: colors.surfaceContainer, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  action: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, minHeight: 48, backgroundColor: colors.surfaceContainerHigh, borderRadius: radii.md },
  actionText: { ...typography.titleSm, color: colors.onSurface, flexShrink: 1 },
  title: { ...typography.headlineMd, color: colors.onSurface },
  muted: { ...typography.bodySm, color: colors.onSurfaceVariant },
  input: { padding: 14, borderRadius: radii.md, borderColor: colors.outline, borderWidth: 1, color: colors.onSurface },
  trackRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 6, borderBottomColor: colors.outlineVariant, borderBottomWidth: 1 },
  trackMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  icon: { padding: 12 },
});
