import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Track } from "@/data/home";
import { colors, radii, spacing, typography } from "@/theme/tokens";

interface RecommendedSongsListProps {
  tracks: Track[];
  onSelectTrack: (track: Track) => void;
  onPressMore?: (track: Track) => void;
}

export function RecommendedSongsList({
  tracks,
  onSelectTrack,
  onPressMore,
}: RecommendedSongsListProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Recommended songs</Text>

      <View style={styles.listContainer}>
        {tracks.map((track, index) => {
          const isLast = index === tracks.length - 1;
          return (
            <View
              key={track.id}
              style={[styles.row, !isLast && styles.rowDivider]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${track.title} by ${track.artist}`}
                onPress={() => onSelectTrack(track)}
                style={({ pressed }) => [
                  styles.trackButton,
                  pressed && styles.rowPressed,
                ]}
              >
                <Image
                  source={track.artwork}
                  style={styles.artwork}
                  resizeMode="cover"
                />
                <View style={styles.textColumn}>
                  <Text style={styles.title} numberOfLines={1}>
                    {track.title}
                  </Text>
                  <Text style={styles.artist} numberOfLines={1}>
                    {track.artist}
                  </Text>
                </View>
              </Pressable>

              <View style={styles.trailing}>
                <Text style={styles.duration}>{track.duration}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`More options for ${track.title}`}
                  onPress={() => onPressMore?.(track)}
                  style={({ pressed }) => [
                    styles.moreButton,
                    pressed && styles.morePressed,
                  ]}
                >
                  <Ionicons
                    name="ellipsis-vertical"
                    size={18}
                    color={colors.onSurfaceVariant}
                  />
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterMd,
  },
  heading: {
    ...typography.headlineMd,
    color: colors.onSurface,
  },
  listContainer: {
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: spacing.gutterSm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.gutterMd,
    paddingVertical: spacing.gutterSm,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  trackButton: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterMd,
  },
  rowPressed: {
    opacity: 0.85,
  },
  artwork: {
    width: 48,
    height: 48,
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
  trailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterSm,
  },
  duration: {
    ...typography.monoSm,
    color: colors.onSurfaceVariant,
    fontVariant: ["tabular-nums"],
  },
  moreButton: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  morePressed: {
    backgroundColor: colors.surfaceContainerHigh,
  },
});
