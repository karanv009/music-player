import { useCallback, useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { router, usePathname } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePlayer } from "@/context/PlayerContext";
import { useVideoSession } from "@/context/VideoSessionContext";
import { colors, typography } from "@/theme/tokens";
import TestVideoEmbed from "./TestVideoEmbed";
import type { PlayerEvent } from "./playerProtocol";

// Mounted at the root, not inside a route: navigating never reloads the iframe.
export default function VideoDock() {
  const { video, generation, autoplay, ready, state, error, foreground, canShow, command, playerWidth, playerHeight, send, stopVideo, retry, reportEvent, reportFailure } = useVideoSession();
  const { pausePlayback, isPlaying: audioPlaying, isLoading: audioLoading } = usePlayer();
  const pathname = usePathname();
  const { top } = useSafeAreaInsets();
  const visible = Boolean(video && foreground && canShow);
  const playing = state === 1 || state === 3;
  const onEvent = useCallback((event: PlayerEvent) => {
    // Also handle playback started from YouTube’s own controls.
    if (event.type === "status" && (event.state === 1 || event.state === 3) && (audioPlaying || audioLoading)) pausePlayback();
    reportEvent(generation, event);
  }, [generation, reportEvent, audioPlaying, audioLoading, pausePlayback]);
  const onFailure = useCallback((reason: string) => reportFailure(generation, reason), [generation, reportFailure]);

  useEffect(() => {
    if (!visible || ready || error) return;
    const timer = setTimeout(() => onFailure("The YouTube player is taking too long to load. Retry or open on YouTube."), 20000);
    return () => clearTimeout(timer);
  }, [visible, ready, error, onFailure]);

  if (!video) return null;
  return <View style={[styles.dock, { paddingTop: top }]}>
    <View style={styles.toolbar}>
      <Ionicons name="logo-youtube" size={22} color={colors.primary} />
      <Pressable style={styles.titleArea} accessibilityRole="button" accessibilityLabel={`Open video controls for ${video.title}`}
        onPress={() => { if (pathname === "/videos") router.setParams({ view: "player" }); else router.navigate({ pathname: "/videos", params: { view: "player" } }); }}>
        <Text numberOfLines={1} style={styles.title}>{video.title}</Text>
        <Text numberOfLines={1} style={styles.subtitle}>{video.artist || "YouTube"}</Text>
      </Pressable>
      {visible && error ? <Pressable accessibilityRole="button" accessibilityLabel="Retry video" style={styles.button} onPress={retry}>
        <Ionicons name="refresh" size={22} color={colors.onSurface} />
      </Pressable> : visible && !ready ? <ActivityIndicator color={colors.primary} style={styles.button} /> :
        <Pressable accessibilityRole="button" accessibilityLabel={playing ? "Pause video" : "Play video"} style={styles.button}
          disabled={!visible || !ready} onPress={() => send(playing ? "pause" : "play")}>
          <Ionicons name={playing ? "pause" : "play"} size={22} color={visible && ready ? colors.onSurface : colors.outline} />
        </Pressable>}
      <Pressable accessibilityRole="button" accessibilityLabel="Close video and stop playback" style={styles.button} onPress={stopVideo}>
        <Ionicons name="close" size={24} color={colors.onSurface} />
      </Pressable>
    </View>
    {visible ? <TestVideoEmbed key={generation} width={playerWidth} height={playerHeight}
      videoId={video.id} autoplay={autoplay} command={command} onEvent={onEvent} onFailure={onFailure} /> :
      <Text style={styles.notice}>{canShow ? "Video paused. Return to the app and tap Play." : "More screen space is needed to display the video."}</Text>}
    {visible && !!error && <Text accessibilityLiveRegion="polite" style={styles.notice}>{error}</Text>}
  </View>;
}
const styles = StyleSheet.create({
  dock: { alignItems: "center", backgroundColor: colors.miniPlayerStart, paddingHorizontal: 10, paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant },
  toolbar: { flexDirection: "row", alignItems: "center", width: "100%", maxWidth: 720, gap: 8, minHeight: 48 },
  titleArea: { flex: 1, justifyContent: "center", minHeight: 44 },
  title: { ...typography.titleSm, color: colors.onSurface },
  subtitle: { ...typography.bodySm, color: colors.onSurfaceVariant },
  button: { width: 44, height: 44, justifyContent: "center", alignItems: "center" },
  notice: { ...typography.bodySm, color: colors.onSurfaceVariant, paddingVertical: 4, textAlign: "center" },
});
