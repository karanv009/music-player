import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlbumsPlaylistsSection } from "@/components/home/AlbumsPlaylistsSection";
import { CategoryFilterBar } from "@/components/home/CategoryFilterBar";
import { HomeHeader } from "@/components/home/HomeHeader";
import { RecentlyPlayedGrid } from "@/components/home/RecentlyPlayedGrid";
import { RecommendedSongsList } from "@/components/home/RecommendedSongsList";
import { TrendingSection } from "@/components/home/TrendingSection";
import { usePlayer } from "@/context/PlayerContext";
import { HOME_FEED } from "@/data/home";
import { colors, radii, spacing, typography } from "@/theme/tokens";

export default function HomeScreen() {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    HOME_FEED.categories[0].id
  );
  const { playTrack, isPlaying, isLoading, togglePlayPause } = usePlayer();

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style="light" />

      <View style={styles.container}>
        <LinearGradient
          pointerEvents="none"
          colors={[
            colors.ambientGlowTop,
            colors.ambientGlowMid,
            colors.ambientGlowEnd,
          ]}
          locations={[0, 0.45, 0.75]}
          start={{ x: 0.22, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.ambientGlow}
        />

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <HomeHeader
            greeting={HOME_FEED.greeting}
            avatarSource={HOME_FEED.profileAvatar}
          />

          <CategoryFilterBar
            categories={HOME_FEED.categories}
            selectedId={selectedCategoryId}
            onSelect={setSelectedCategoryId}
          />

          <Pressable
            accessibilityRole="button"
            disabled={isLoading}
            onPress={() => {
              if (isPlaying) togglePlayPause();
              router.push("/video-test");
            }}
            style={({ pressed }) => [
              styles.videoButton,
              (pressed || isLoading) && { opacity: 0.65 },
            ]}
          >
            <Ionicons name="logo-youtube" size={22} color={colors.primary} />
            <Text style={styles.videoButtonText}>Test YouTube Player</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.onSurfaceVariant} />
          </Pressable>

          <RecentlyPlayedGrid
            tracks={HOME_FEED.recentlyPlayed}
            onSelectTrack={playTrack}
          />

          <TrendingSection
            spotlight={HOME_FEED.trendingSpotlight}
            albums={HOME_FEED.trendingAlbums}
            onSelectTrack={playTrack}
          />

          <RecommendedSongsList
            tracks={HOME_FEED.recommendedSongs}
            onSelectTrack={playTrack}
          />

          <AlbumsPlaylistsSection items={HOME_FEED.albumsAndPlaylists} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  ambientGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 320,
  },
  scrollView: {
    flex: 1,
  },
  videoButton: {
    marginHorizontal: spacing.pageMargin,
    padding: spacing.gutterLg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterMd,
    backgroundColor: colors.primaryContainer,
    borderRadius: radii.md,
  },
  videoButtonText: {
    ...typography.titleMd,
    color: colors.onPrimaryContainer,
    flex: 1,
  },
  scrollContent: {
    paddingTop: spacing.gutterXl,
    paddingBottom: 168,
    gap: spacing.section,
  },
});
