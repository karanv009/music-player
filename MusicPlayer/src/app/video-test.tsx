import { useCallback, useEffect, useState } from "react";
import {
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import TestVideoEmbed from "@/components/video/TestVideoEmbed";
import { colors, radii, spacing, typography } from "@/theme/tokens";

const TEST_VIDEO_ID = "M7lc1UVf-VE";

export default function VideoTestScreen() {
  const { width } = useWindowDimensions();
  const playerWidth = Math.min(width - spacing.pageMargin * 2, 720);
  const playerHeight = Math.max(200, Math.round(playerWidth * 9 / 16));
  const [focused, setFocused] = useState(false);
  const [foreground, setForeground] = useState(
    AppState.currentState !== "background" && AppState.currentState !== "inactive"
  );
  const [status, setStatus] = useState("Loading player…");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, [])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      setForeground(state === "active");
      if (state === "active") {
        setError(null);
        setStatus("Loading player…");
      }
    });
    return () => subscription.remove();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.canGoBack() ? router.back() : router.replace("/tabs")}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.title}>YouTube Player Test</Text>
        </View>

        <Text style={styles.description}>
          Tap the play button inside the official YouTube player.
        </Text>

        {playerWidth >= 200 && focused && foreground ? (
          <View style={styles.player}>
            <TestVideoEmbed
              key={attempt}
              width={playerWidth}
              height={playerHeight}
              videoId={TEST_VIDEO_ID}
              onReady={() => {
                setStatus("Ready — tap play");
                console.log("YouTube player ready");
              }}
              onChangeState={(state) => {
                setStatus(state);
                console.log("YouTube player state:", state);
              }}
              onError={(reason) => {
                setError(reason || "Unknown playback error");
                setStatus("Playback failed");
                console.warn("YouTube player error:", reason);
              }}
            />
          </View>
        ) : (
          <Text style={styles.description}>
            {playerWidth < 200
              ? "The window is too narrow for embedded playback."
              : "Video playback is paused while this screen is not active."}
          </Text>
        )}

        <Text style={styles.status} accessibilityLiveRegion="polite">
          {status}
        </Text>
        {error && (
          <View style={styles.errorSection}>
            <Text selectable style={styles.error}>YouTube error: {error}</Text>
            <Pressable
              accessibilityRole="button"
              style={styles.retry}
              onPress={() => {
                setError(null);
                setStatus("Loading player…");
                setAttempt((value) => value + 1);
              }}
            >
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        )}
        <Text style={styles.description}>Video ID: {TEST_VIDEO_ID}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.pageMargin, gap: spacing.gutterLg },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.gutterMd },
  backButton: {
    padding: spacing.gutterSm,
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.full,
  },
  title: { ...typography.headlineLg, color: colors.onSurface, flex: 1 },
  description: { ...typography.bodyMd, color: colors.onSurfaceVariant },
  player: { alignSelf: "center", backgroundColor: "#000" },
  status: { ...typography.titleMd, color: colors.primary },
  errorSection: { gap: spacing.gutterMd },
  error: { ...typography.bodyMd, color: colors.primary },
  retry: {
    alignSelf: "flex-start",
    paddingVertical: spacing.gutterMd,
    paddingHorizontal: spacing.gutterLg,
    borderRadius: radii.md,
    backgroundColor: colors.primaryContainer,
  },
  retryText: { ...typography.titleSm, color: colors.onPrimaryContainer },
});
