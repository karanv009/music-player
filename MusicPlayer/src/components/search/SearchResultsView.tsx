import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { CategoryFilterBar } from "@/components/home/CategoryFilterBar";
import type { Category, Track } from "@/data/home";
import { PROVIDER_LABELS } from "@/services/musicApi";
import { colors, radii, spacing, typography } from "@/theme/tokens";

interface SearchResultsViewProps {
  filters: Category[];
  selectedFilterId: string;
  onSelectFilter: (id: string) => void;
  results: Track[];
  currentTrackId: string;
  onSelectTrack: (track: Track) => void;
  onPressMore?: (track: Track) => void;
}

export function SearchResultsView({
  filters,
  selectedFilterId,
  onSelectFilter,
  results,
  currentTrackId,
  onSelectTrack,
  onPressMore,
}: SearchResultsViewProps) {
  return (
    <View style={styles.container}>
      <CategoryFilterBar
        categories={filters}
        selectedId={selectedFilterId}
        onSelect={onSelectFilter}
      />

      <View style={styles.resultsSection}>
        <Text style={styles.heading}>Songs</Text>

        {results.length === 0 ? (
          <Text style={styles.emptyText}>
            No matching songs found. Try another search.
          </Text>
        ) : (
          <View style={styles.list}>
            {results.map((track) => {
              const isPlayingTrack = track.id === currentTrackId;
              const rowInner = (
                <>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${track.title} by ${track.artist}${track.provider ? ` · ${PROVIDER_LABELS[track.provider]}` : ""}`}
                    onPress={() => onSelectTrack(track)}
                    style={({ pressed }) => [
                      styles.trackButton,
                      pressed && styles.pressedOpacity,
                    ]}
                  >
                    <Image
                      source={track.artwork}
                      style={styles.artwork}
                      resizeMode="cover"
                    />
                    <View style={styles.textColumn}>
                      <View style={styles.titleRow}>
                        {isPlayingTrack && (
                          <Ionicons
                            name="stats-chart"
                            size={14}
                            color={colors.primary}
                          />
                        )}
                        <Text
                          style={[
                            styles.title,
                            isPlayingTrack && styles.titleActive,
                          ]}
                          numberOfLines={1}
                        >
                          {track.title}
                        </Text>
                      </View>
                      <Text style={styles.artist} numberOfLines={1}>
                        {track.artist}{track.provider === "youtube" ? " · Watch video" : track.provider ? ` · ${PROVIDER_LABELS[track.provider]}` : ""}
                      </Text>
                    </View>
                  </Pressable>

                  <View style={styles.trailing}>
                    <Text style={styles.duration}>{track.duration}</Text>
                    {onPressMore && <Pressable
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
                    </Pressable>}
                  </View>
                </>
              );

              

              return (
                <View key={track.id} style={styles.rowCard}>
                  {rowInner}
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.gutterXl,
  },
  resultsSection: {
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterMd,
  },
  heading: {
    ...typography.headlineMd,
    color: colors.onSurface,
  },
  emptyText: {
    ...typography.bodyMd,
    color: colors.onSurfaceVariant,
    paddingVertical: spacing.gutterMd,
  },
  list: { gap:6 },
  rowCard: { flexDirection:"row", alignItems:"center", minHeight:68, gap:4, paddingVertical:3 },
  rowCardActive: { backgroundColor:"transparent" },
  trackButton: { flex:1, minWidth:0, flexDirection:"row", alignItems:"center", gap:13 },
  pressedOpacity: {
    opacity: 0.85,
  },
  artwork: { width:62, height:62, borderRadius:12 },
  textColumn: { flex:1, minWidth:0, gap:3 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterXs,
  },
  title: { ...typography.titleMd, fontSize:18, lineHeight:24, fontWeight:"700", flexShrink:1, color:colors.onSurface },
  titleActive: {
    color: colors.primary,
  },
  artist: { ...typography.bodyMd, fontSize:14, lineHeight:20, color:colors.onSurfaceVariant },
  trailing: { flexDirection:"row", alignItems:"center", gap:2 },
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
