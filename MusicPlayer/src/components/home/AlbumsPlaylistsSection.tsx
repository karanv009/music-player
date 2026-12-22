import React from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { AlbumPlaylist } from "@/data/home";
import { colors, radii, spacing, typography } from "@/theme/tokens";

interface AlbumsPlaylistsSectionProps {
  items: AlbumPlaylist[];
  onSelectItem?: (item: AlbumPlaylist) => void;
}

export function AlbumsPlaylistsSection({
  items,
  onSelectItem,
}: AlbumsPlaylistsSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Albums & playlists</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carouselContent}
      >
        {items.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}, ${item.subtitle}`}
            onPress={() => onSelectItem?.(item)}
            style={({ pressed }) => [
              styles.card,
              pressed && styles.cardPressed,
            ]}
          >
            <View style={styles.artworkContainer}>
              <Image
                source={item.artwork}
                style={styles.artwork}
                resizeMode="cover"
              />
            </View>
            <View style={styles.meta}>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {item.subtitle}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.gutterMd,
  },
  headerRow: {
    paddingHorizontal: spacing.pageMargin,
  },
  heading: {
    ...typography.headlineMd,
    color: colors.onSurface,
  },
  carouselContent: {
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterMd,
  },
  card: {
    width: 176,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: spacing.gutterMd,
    gap: spacing.gutterSm,
  },
  cardPressed: {
    backgroundColor: colors.surfaceContainer,
  },
  artworkContainer: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceContainerHigh,
    overflow: "hidden",
  },
  artwork: {
    width: "100%",
    height: "100%",
  },
  meta: {
    gap: spacing.gutterXs,
  },
  title: {
    ...typography.titleSm,
    color: colors.onSurface,
  },
  subtitle: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
});
