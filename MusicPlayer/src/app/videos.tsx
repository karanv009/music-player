import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { toVideoSelection } from "@/components/video/selection";
import { nextItem, orderedQueue } from "@/utils/playbackOrder";
import { VideoId } from "@/components/video/playerProtocol";
import { TrackRow } from "@/components/TrackActionsSheet";
import { usePlayer } from "@/context/PlayerContext";
import { useVideoSession, type VideoSelection } from "@/context/VideoSessionContext";
import { shareVideoLink } from "@/services/shareVideo";
import { searchMusic } from "@/services/musicApi";
import type { Track } from "@/data/home";
import { colors, radii, typography } from "@/theme/tokens";

const validId = (id: unknown): id is string => VideoId.safeParse(id).success;
const time = (seconds: number) => {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
};

function IconButton({ icon, label, onPress, disabled = false, primary = false, active = false, badge }: {
  icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; onPress: () => void;
  disabled?: boolean; primary?: boolean; active?: boolean; badge?: string;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, selected: active }} disabled={disabled}
    style={({ pressed }) => [styles.iconButton, primary && styles.primaryButton, (disabled || pressed) && { opacity: 0.45 }]} onPress={onPress}>
    <Ionicons name={icon} size={primary ? 33 : 25} color={primary ? colors.onPrimary : active ? colors.primary : colors.onSurface} />
    {badge && <Text style={styles.repeatBadge}>{badge}</Text>}
    {active && <View style={styles.activeDot} />}
  </Pressable>;
}

function VideoNowPlaying({ video }: { video: VideoSelection }) {
  const { stopVideo, ready, state, elapsed, duration, error, hint, foreground, canShow, generation, send, seek, retry, reportFailure, queue, shuffle, shuffleOrder, repeat, toggleShuffle, cycleRepeat, nextVideo, previousVideo } = useVideoSession();
  const [sliderWidth, setSliderWidth] = useState(0);
  const sharing = useRef(false);
  const [openingShare, setOpeningShare] = useState(false);
  const openDownload = async () => {
    if (sharing.current) return;
    sharing.current = true;
    setOpeningShare(true);
    try {
      const handedOff = await shareVideoLink(video.id, { directSnaptube: true, title: video.title, duration, artworkUrl: video.artworkUrl });
      // Navigate behind the native chooser if it resolves early; on return,
      // Library is already focused and its existing audio refresh can run.
      if (handedOff) {
        stopVideo();
        router.dismissTo({ pathname: "/tabs/library", params: { section: "downloads", playlistId: "" } });
      }
    } finally {
      sharing.current = false;
      setOpeningShare(false);
    }
  };
  const playing = state === 1 || state === 3;
  const progress = duration > 0 ? Math.min(1, elapsed / duration) : 0;
  const controllable = ready && !error && foreground && canShow;
  const hasNext = !!nextItem(orderedQueue(queue, shuffleOrder, shuffle), video.id, repeat);
  const status = error || hint || (!canShow ? "More screen space is needed to display the video." : !foreground ? "Video paused while the app is inactive." : !ready ? "Loading YouTube player…" : state === 3 ? "Buffering…" : state === 0 ? "Video ended" : "");
  return <>
    <ScrollView style={styles.detailsScroll} contentContainerStyle={styles.details} keyboardShouldPersistTaps="handled">
      <View style={styles.meta}>
        <View style={styles.metaText}>
          <Text style={styles.songTitle} numberOfLines={2}>{video.title}</Text>
          <Text style={styles.artist} numberOfLines={2}>{video.artist || "YouTube"}</Text>
        </View>
        <Ionicons name="logo-youtube" color={colors.primary} size={26} accessibilityLabel="YouTube" />
      </View>
      <Pressable accessibilityRole="adjustable" accessibilityLabel="Video progress"
        accessibilityValue={{ min: 0, max: Math.floor(duration), now: Math.min(Math.floor(elapsed), Math.floor(duration)) }}
        accessibilityActions={[{ name: "increment", label: "Forward 10 seconds" }, { name: "decrement", label: "Back 10 seconds" }]}
        onAccessibilityAction={({ nativeEvent }) => seek(elapsed + (nativeEvent.actionName === "increment" ? 10 : -10))}
        disabled={!controllable || duration <= 0}
        onLayout={(e) => setSliderWidth(e.nativeEvent.layout.width)}
        onPress={(e) => { if (sliderWidth > 0) seek(e.nativeEvent.locationX / sliderWidth * duration); }}
        style={styles.seekTarget}>
        <View pointerEvents="none" style={styles.seekTrack}>
          <View style={[styles.seekFill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
      </Pressable>
      <View style={styles.timeRow}>
        <Text style={styles.time}>{time(elapsed)}</Text>
        <Text style={styles.time}>{duration > 0 ? time(duration) : "—:—"}</Text>
      </View>
      <View style={styles.transport}>
        <IconButton icon="shuffle" label={shuffle ? "Shuffle on" : "Shuffle off"} active={shuffle} disabled={queue.length < 2} onPress={toggleShuffle} />
        <IconButton icon="play-skip-back" label="Previous video" disabled={!controllable && queue.length < 2} onPress={previousVideo} />
        <IconButton icon={playing ? "pause" : "play"} label={playing ? "Pause video" : "Play video"}
          primary disabled={!controllable} onPress={() => send(playing ? "pause" : "play")} />
        <IconButton icon="play-skip-forward" label="Next video" disabled={!hasNext} onPress={nextVideo} />
        <IconButton icon="repeat" label={`Repeat: ${repeat}`} active={repeat !== "off"} badge={repeat === "one" ? "1" : undefined} onPress={cycleRepeat} />
      </View>
      {!!status && <View style={styles.statusRow}>
        {foreground && canShow && !ready && !error && <ActivityIndicator size="small" color={colors.primary} />}
        <Text accessibilityLiveRegion="polite" style={error ? styles.error : styles.status}>{status}</Text>
      </View>}
      {!!error && <Pressable accessibilityRole="button" style={styles.secondaryAction} onPress={retry}>
        <Ionicons name="refresh" color={colors.primary} size={18} /><Text style={styles.actionText}>Retry video</Text>
      </Pressable>}
      <View style={styles.downloadArea}>
        <Pressable accessibilityRole="button" accessibilityLabel="Download" accessibilityHint="Opens Snaptube for permitted downloads"
          style={({ pressed }) => [styles.downloadAction, (pressed || openingShare) && { opacity: 0.8 }]} disabled={openingShare} onPress={() => { void openDownload(); }}>
          <Ionicons name="download-outline" color={colors.onPrimary} size={25} />
          <Text style={styles.downloadText}>{openingShare ? "Opening…" : "Download"}</Text>
        </Pressable>
        <Text style={styles.downloadHint}>Open Snaptube for audio options</Text>
        <Pressable accessibilityRole="link" accessibilityLabel="Open in YouTube" hitSlop={4} style={styles.youtubeLink} onPress={() => {
          if (playing) send("pause");
          void Linking.openURL("https://www.youtube.com/watch?v=" + video.id).catch(() => reportFailure(generation, "Could not open YouTube."));
        }}>
          <Ionicons name="open-outline" color={colors.onSurfaceVariant} size={13} />
          <Text style={styles.youtubeText}>YouTube</Text>
        </Pressable>
      </View>
    </ScrollView>
  </>;
}

export default function VideosScreen() {
  const { videoId, title, artist, view } = useLocalSearchParams<{ videoId?: string; title?: string; artist?: string; view?: string }>();
  const { pausePlayback } = usePlayer();
  const { video, selectVideo } = useVideoSession();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  // Explicit video selection replaces the current session. Merely leaving
  // this route does not pause, reset, or unmount the root-mounted video.
  useEffect(() => {
    if (!validId(videoId)) return;
    pausePlayback();
    selectVideo({ id: videoId, title: typeof title === "string" ? title : "YouTube video", artist: typeof artist === "string" ? artist : "YouTube" });
    router.setParams({ view: "player", videoId: "", title: "", artist: "" });
  }, [videoId, title, artist, pausePlayback, selectVideo]);
  useEffect(() => {
    if (!query.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void searchMusic(query.trim(), controller.signal).then(({ tracks, providers }) => {
        if (controller.signal.aborted) return;
        setResults(tracks.filter((t) => t.provider === "youtube" && validId(t.providerId)));
        if (providers.youtube !== "ok") setSearchError("YouTube search is currently unavailable.");
      }).catch(() => { if (!controller.signal.aborted) setSearchError("Could not search. Check your connection."); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 450);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);
  function changeQuery(text: string) {
    if (query === text) return;
    setQuery(text); setResults([]); setSearchError(""); setLoading(Boolean(text.trim()));
  }
  const selected = view !== "browse" ? video : null;
  const goBack = () => router.canGoBack() ? router.back() : router.replace("/tabs");
  return <SafeAreaView style={styles.root} edges={video ? ["bottom", "left", "right"] : ["top", "bottom", "left", "right"]}>
    <StatusBar style="light" />
    <LinearGradient colors={["#520416", "#2C0610", colors.surface]} locations={[0, 0.42, 1]} pointerEvents="none" style={StyleSheet.absoluteFill} />
    <View style={styles.screen}>
      <View style={styles.header}>
        <IconButton icon="chevron-down" label="Back to music" onPress={goBack} />
        <Text style={styles.headerLabel}>{selected ? "NOW PLAYING" : "YOUTUBE VIDEOS"}</Text>
        {selected ? <IconButton icon="search" label="Browse YouTube videos" onPress={() => router.setParams({ view: "browse" })} /> : <View style={styles.headerSpacer} />}
      </View>
      {selected ? <VideoNowPlaying key={selected.id} video={selected} /> : <ScrollView style={styles.detailsScroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.browse}>
        <Text style={styles.songTitle}>Find a video</Text>
        <View style={styles.searchField}>
          <Ionicons name="search" size={22} color={colors.onSurfaceVariant} />
          <TextInput style={styles.input} placeholder="Search YouTube videos" placeholderTextColor={colors.onSurfaceVariant}
            value={query} onChangeText={changeQuery} maxLength={200} returnKeyType="search" />
        </View>
        {loading ? <ActivityIndicator color={colors.primary} /> : searchError ? <Text style={styles.error}>{searchError}</Text> :
          query.trim() && !results.length ? <Text style={styles.status}>No matching videos.</Text> : null}
        {results.map((track) => <TrackRow key={track.id} track={track} onPress={() => {
          if (validId(track.providerId)) {
            pausePlayback();
            const selection = toVideoSelection(track);
            if (selection) selectVideo(selection, results.flatMap((item) => {
              const candidate = toVideoSelection(item);
              return candidate ? [candidate] : [];
            }));
            router.setParams({ view: "player", videoId: "", title: "", artist: "" });
          }
        }} />)}
      </ScrollView>}
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  screen: { flex: 1, width: "100%", maxWidth: 752, alignSelf: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 0 },
  headerLabel: { ...typography.labelSm, letterSpacing: 1.5, color: colors.onSurfaceVariant },
  headerSpacer: { width: 44 },
  iconButton: { width: 44, height: 48, borderRadius: radii.full, alignItems: "center", justifyContent: "center" },
  primaryButton: { width: 76, height: 76, backgroundColor: colors.primary },
  detailsScroll: { flex: 1 },
  details: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, gap: 8, justifyContent: "space-between" },
  meta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 },
  metaText: { flex: 1 },
  songTitle: { ...typography.headlineLg, fontSize: 26, lineHeight: 31, color: colors.onSurface },
  artist: { ...typography.bodyMd, color: colors.onSurfaceVariant, marginTop: 4 },
  seekTarget: { height: 32, justifyContent: "center", marginTop: 6 },
  seekTrack: { height: 5, backgroundColor: "#665159", borderRadius: 3 },
  seekFill: { height: 5, backgroundColor: colors.primary, borderRadius: 3 },
  timeRow: { flexDirection: "row", justifyContent: "space-between", marginTop: -8 },
  time: { ...typography.monoSm, color: colors.onSurfaceVariant },
  transport: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginVertical: 6 },
  activeDot: { position: "absolute", bottom: 5, width: 4, height: 4, backgroundColor: colors.primary, borderRadius: 2 },
  repeatBadge: { position: "absolute", top: 5, right: 4, fontSize: 10, fontWeight: "700", color: colors.primary },
  downloadArea: { gap: 3, alignItems: "stretch" },
  downloadAction: { minHeight: 54, borderRadius: radii.lg, backgroundColor: colors.primary, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  downloadText: { ...typography.titleSm, fontSize: 18, color: colors.onPrimary },
  downloadHint: { ...typography.bodySm, color: colors.onSurfaceVariant, textAlign: "center", fontSize: 11 },
  youtubeLink: { minHeight: 44, alignSelf: "center", flexDirection: "row", alignItems: "center", justifyContent: "center", paddingHorizontal: 12, gap: 4 },
  youtubeText: { ...typography.bodySm, color: colors.onSurfaceVariant, fontSize: 11 },
  statusRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  status: { ...typography.bodySm, color: colors.onSurfaceVariant, flexShrink: 1, textAlign: "center" },
  error: { ...typography.bodyMd, color: colors.primary, flexShrink: 1 },
  secondaryAction: { minHeight: 48, borderRadius: radii.md, borderColor: colors.outlineVariant, borderWidth: 1, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
  actionText: { ...typography.titleSm, color: colors.onSurface },
  browse: { padding: 16, gap: 14 },
  searchField: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, backgroundColor: colors.surfaceContainerHigh, borderRadius: radii.md },
  input: { flex: 1, paddingVertical: 14, color: colors.onSurface, ...typography.bodyMd },
});
