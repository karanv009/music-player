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
              <Text style={styles.title} numberOfLines={1}>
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
  grid: { gap: 6 },
  card: { flexDirection:"row", alignItems:"center", minHeight:68, gap:13, paddingVertical:3 },
  cardPressed: {
    backgroundColor: colors.surfaceContainer,
  },
  artwork: { width:62, height:62, borderRadius:12 },
  textColumn: { flex:1, minWidth:0, gap:3 },
  title: { ...typography.titleMd, fontSize:18, lineHeight:24, fontWeight:"700", flexShrink:1, color:colors.onSurface },
  artist: { ...typography.bodyMd, fontSize:14, lineHeight:20, color:colors.onSurfaceVariant },
});
