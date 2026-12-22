import React from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import type { Track } from "@/data/home";
import { colors, radii, spacing, typography } from "@/theme/tokens";

interface TrendingSectionProps {
  spotlight: Track;
  albums: Track[];
  onSelectTrack: (track: Track) => void;
}

export function TrendingSection({
  spotlight,
  albums,
  onSelectTrack,
}: TrendingSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Trending music</Text>
      </View>

      <View style={styles.spotlightWrapper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Play ${spotlight.title} by ${spotlight.artist}`}
          onPress={() => onSelectTrack(spotlight)}
          style={({ pressed }) => [pressed && styles.spotlightPressed]}
        >
          <LinearGradient
            colors={[
              colors.primaryContainer,
              colors.spotlightMid,
              colors.surfaceContainerLow,
            ]}
            locations={[0, 0.55, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.spotlightCard}
          >
            <Image
              source={spotlight.artwork}
              style={styles.spotlightArtwork}
              resizeMode="cover"
            />

            <View style={styles.spotlightInfo}>
              <Text style={styles.spotlightTitle} numberOfLines={1}>
                {spotlight.title}
              </Text>
              <Text style={styles.spotlightSubtitle} numberOfLines={1}>
                {spotlight.artist} · {spotlight.duration}
              </Text>
            </View>

            <View style={styles.playButton}>
              <Ionicons
                name="play"
                size={20}
                color={colors.primaryContainer}
                style={styles.playIconOffset}
              />
            </View>
          </LinearGradient>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carouselContent}
      >
        {albums.map((album) => (
          <Pressable
            key={album.id}
            accessibilityRole="button"
            accessibilityLabel={`${album.title} by ${album.artist}`}
            onPress={() => onSelectTrack(album)}
            style={({ pressed }) => [
              styles.albumCard,
              pressed && styles.albumPressed,
            ]}
          >
            <View style={styles.albumArtworkContainer}>
              <Image
                source={album.artwork}
                style={styles.albumArtwork}
                resizeMode="cover"
              />
            </View>
            <View style={styles.albumMeta}>
              <Text style={styles.albumTitle} numberOfLines={1}>
                {album.title}
              </Text>
              <Text style={styles.albumArtist} numberOfLines={1}>
                {album.artist}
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
  spotlightWrapper: {
    paddingHorizontal: spacing.pageMargin,
  },
  spotlightCard: {
    borderRadius: radii.lg,
    padding: spacing.gutterMd,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterMd,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  spotlightPressed: {
    opacity: 0.95,
  },
  spotlightArtwork: {
    width: 80,
    height: 80,
    borderRadius: radii.md,
  },
  spotlightInfo: {
    flex: 1,
    minWidth: 0,
    gap: spacing.gutterXs,
  },
  spotlightTitle: {
    ...typography.titleMd,
    color: colors.onPrimaryContainer,
  },
  spotlightSubtitle: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: colors.onPrimaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  playIconOffset: {
    marginLeft: 2,
  },
  carouselContent: {
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterMd,
  },
  albumCard: {
    width: 144,
    gap: spacing.gutterSm,
  },
  albumPressed: {
    opacity: 0.9,
  },
  albumArtworkContainer: {
    width: 144,
    height: 144,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceContainerHigh,
    overflow: "hidden",
  },
  albumArtwork: {
    width: "100%",
    height: "100%",
  },
  albumMeta: {
    gap: spacing.gutterXs,
  },
  albumTitle: {
    ...typography.titleSm,
    color: colors.onSurface,
  },
  albumArtist: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
});
