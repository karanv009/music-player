import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { Track } from "@/data/home";
import { colors, radii, spacing, typography } from "@/theme/tokens";

interface RecentlyPlayedGridProps {
  tracks: Track[];
  onSelectTrack: (track: Track) => void;
}

export function RecentlyPlayedGrid({
  tracks,
  onSelectTrack,
}: RecentlyPlayedGridProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Recently played</Text>

      <View style={styles.grid}>
        {tracks.map((track) => (
          <Pressable
            key={track.id}
            accessibilityRole="button"
            accessibilityLabel={`${track.title} by ${track.artist}`}
            onPress={() => onSelectTrack(track)}
            style={({ pressed }) => [
              styles.card,
              pressed && styles.cardPressed,
            ]}
          >
            <Image
              source={track.artwork}
              style={styles.artwork}
              resizeMode="cover"
            />
            <View style={styles.textColumn}>
              <Text style={styles.title} numberOfLines={2}>
                {track.title}
              </Text>
              <Text style={styles.artist} numberOfLines={1}>
                {track.artist}
              </Text>
            </View>
          </Pressable>
        ))}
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
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.gutterSm,
  },
  card: {
    width: "48.8%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterSm,
    padding: spacing.gutterXs,
    paddingRight: spacing.gutterSm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  cardPressed: {
    backgroundColor: colors.surfaceContainer,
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
    lineHeight: 17,
    color: colors.onSurface,
  },
  artist: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
});
