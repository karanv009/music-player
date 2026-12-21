import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, AppState, Linking, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import TestVideoEmbed from "@/components/video/TestVideoEmbed";
import { Action, TrackRow } from "@/components/TrackActionsSheet";
import { usePlayer } from "@/context/PlayerContext";
import { searchMusic } from "@/services/musicApi";
import type { Track } from "@/data/home";
import { colors, radii, typography } from "@/theme/tokens";

const validId = (id: unknown): id is string => typeof id === "string" && /^[\w-]{11}$/.test(id);

export default function VideosScreen() {
  const { videoId, title } = useLocalSearchParams<{ videoId?: string; title?: string }>();
  const { width } = useWindowDimensions();
  const { pausePlayback } = usePlayer();
  const [selected, setSelected] = useState<{ id: string; title: string } | null>(null);
  const video = selected ?? (validId(videoId) ? { id: videoId, title: typeof title === "string" ? title : "YouTube video" } : null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [focused, setFocused] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState !== "background" && AppState.currentState !== "inactive");
  const [status, setStatus] = useState("Tap play in the video.");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const playerWidth = Math.min(width - 32, 720);
  useFocusEffect(useCallback(() => { pausePlayback(); setFocused(true); return () => setFocused(false); }, [pausePlayback]));
  useEffect(() => {
    const listener = AppState.addEventListener("change", (state) => { setForeground(state === "active"); });
    return () => listener.remove();
  }, []);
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
  return <SafeAreaView style={styles.root}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Action icon="arrow-back" label="Back to music" onPress={() => router.canGoBack() ? router.back() : router.replace("/tabs")} />
      <Text style={styles.heading}>YouTube videos</Text>
      <TextInput style={styles.input} placeholder="Search YouTube videos" placeholderTextColor={colors.onSurfaceVariant} value={query} onChangeText={changeQuery} />
      {video && <>
        <Text style={styles.heading}>{video.title}</Text>
        {focused && foreground && playerWidth >= 200 ? <View style={{ alignSelf: "center", backgroundColor: "#000" }}>
          <TestVideoEmbed key={video.id + ":" + attempt} videoId={video.id} width={playerWidth} height={Math.max(200, Math.round(playerWidth * 9 / 16))}
            onReady={() => setStatus("Ready — tap play")} onChangeState={setStatus} onError={(reason) => setError(reason || "Video unavailable")} />
        </View> : <Text style={styles.text}>Video playback requires an active screen at least 200 pixels wide.</Text>}
        <Text accessibilityLiveRegion="polite" style={styles.text}>{error ? "Unable to play embedded video: " + error : status}</Text>
        {error && <Action icon="refresh" label="Retry video" onPress={() => { setError(""); setAttempt((v) => v + 1); }} />}
        <Action icon="open-outline" label="Open on YouTube" onPress={() => { void Linking.openURL("https://www.youtube.com/watch?v=" + video.id).catch(() => setError("Could not open YouTube.")); }} />
      </>}
      {loading ? <ActivityIndicator color={colors.primary} /> : searchError ? <Text style={styles.text}>{searchError}</Text> :
        query.trim() && !results.length ? <Text style={styles.text}>No matching videos.</Text> : null}
      {results.map((track) => <TrackRow key={track.id} track={track} onPress={() => {
        if (!validId(track.providerId)) return;
        setSelected({ id: track.providerId, title: track.title }); setError(""); setStatus("Loading player…"); setAttempt((v) => v + 1);
      }} />)}
      {!video && !query.trim() && <Text style={styles.text}>Search for a video to watch in the official YouTube player.</Text>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  content: { padding: 16, gap: 14 },
  heading: { ...typography.headlineLg, color: colors.onSurface },
  text: { ...typography.bodyMd, color: colors.onSurfaceVariant },
  input: { padding: 14, borderRadius: radii.md, color: colors.onSurface, backgroundColor: colors.surfaceContainerHigh },
});
