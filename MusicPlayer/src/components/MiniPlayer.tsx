import React from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { usePlayer } from "@/context/PlayerContext";
import { colors, radii, spacing, typography } from "@/theme/tokens";

export function MiniPlayer() {
  const router = useRouter();
  const { currentTrack, hasTrack, isPlaying, progress, isLoading, playbackError, togglePlayPause, nextTrack } =
    usePlayer();

  if (!hasTrack) return null;

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <LinearGradient
        colors={[colors.miniPlayerStart, colors.surfaceContainerLow]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.card}
      >
        <View style={styles.contentRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open Now Playing for ${currentTrack.title}`}
            onPress={() => router.push("/player")}
            style={styles.trackInfo}
          >
            <Image
              source={currentTrack.artwork}
              style={styles.artwork}
              resizeMode="cover"
            />
            <View style={styles.textColumn}>
              <Text style={styles.title} numberOfLines={1}>
                {currentTrack.title}
              </Text>
              <Text style={styles.artist} numberOfLines={1}>
                {isLoading ? "Loading audio…" : currentTrack.artist}
              </Text>
            </View>
          </Pressable>

          <View style={styles.controls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? "Pause" : "Play"}
              accessibilityState={{ selected: isPlaying }}
              onPress={togglePlayPause}
              disabled={isLoading}
              style={({ pressed }) => [
                styles.playButton,
                pressed && styles.controlPressed,
              ]}
            >
              {isLoading ? <ActivityIndicator color={colors.onPrimaryContainer} /> : <Ionicons
                name={isPlaying ? "pause" : "play"}
                size={20}
                color={colors.onPrimaryContainer}
              />}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next track"
              onPress={nextTrack}
              style={({ pressed }) => [
                styles.nextButton,
                pressed && styles.nextPressed,
              ]}
            >
              <Ionicons name="play-skip-forward" size={20} color={colors.onSurface} />
            </Pressable>
          </View>
        </View>

        {playbackError && <Text accessibilityLiveRegion="polite" style={styles.error}>{playbackError}</Text>}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.round(progress * 100)}%` },
            ]}
          />
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: spacing.gutterMd,
    paddingBottom: spacing.gutterSm,
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    overflow: "hidden",
  },
  contentRow: {
    padding: spacing.gutterSm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.gutterMd,
  },
  trackInfo: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterMd,
  },
  artwork: {
    width: 44,
    height: 44,
    borderRadius: radii.default,
  },
  textColumn: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...typography.titleSm,
    color: colors.onSurface,
  },
  artist: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterXs,
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  nextButton: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  controlPressed: {
    transform: [{ scale: 0.95 }],
  },
  nextPressed: {
    transform: [{ scale: 0.95 }],
    backgroundColor: colors.surfaceContainerHighest,
  },
  error: { ...typography.bodySm, color: colors.primary, paddingHorizontal: spacing.gutterMd, paddingBottom: spacing.gutterSm },
  progressTrack: {
    width: "100%",
    height: 2,
    backgroundColor: colors.surfaceContainerHighest,
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.primary,
  },
});
