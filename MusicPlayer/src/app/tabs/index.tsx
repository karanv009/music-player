import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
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
import { useLibrary } from "@/context/LibraryContext";
import { TrackActionsSheet } from "@/components/TrackActionsSheet";
import { searchMusic } from "@/services/musicApi";
import type { Track } from "@/data/home";
import { usePlayer } from "@/context/PlayerContext";
import { HOME_FEED } from "@/data/home";
import { colors, radii, spacing, typography } from "@/theme/tokens";

export default function HomeScreen() {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    HOME_FEED.categories[0].id
  );
  const { playTrack } = usePlayer();
  const { recent, playlists, storageError } = useLibrary();
  const [songs, setSongs] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [options, setOptions] = useState<Track | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true); setError(""); setSongs([]);
      const genre = HOME_FEED.categories.find((c) => c.id === selectedCategoryId)?.label;
      void searchMusic(selectedCategoryId === "all" ? "acoustic" : genre ?? "music", controller.signal)
        .then(({ tracks }) => { if (!controller.signal.aborted) setSongs(tracks.filter((t) => t.provider !== "youtube")); })
        .catch(() => { if (!controller.signal.aborted) setError("Could not load discovery. Try Search."); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [selectedCategoryId]);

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
            onPressSettings={() => router.push("/settings")}
            onPressProfile={() => router.push("/tabs/library")}
          />

          <CategoryFilterBar
            categories={HOME_FEED.categories}
            selectedId={selectedCategoryId}
            onSelect={setSelectedCategoryId}
          />

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/videos")}
            style={({ pressed }) => [
              styles.videoButton,
              pressed && { opacity: 0.65 },
            ]}
          >
            <Ionicons name="logo-youtube" size={22} color={colors.primary} />
            <Text style={styles.videoButtonText}>YouTube videos</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.onSurfaceVariant} />
          </Pressable>

          {storageError && <Text style={styles.message}>{storageError}</Text>}
          {recent.length ? <RecentlyPlayedGrid tracks={recent.slice(0, 6)} onSelectTrack={(track) => playTrack(track, recent)} /> :
            <View><Text style={styles.heading}>Recently played</Text><Text style={styles.message}>Songs you play will appear here.</Text></View>}
          {loading ? <ActivityIndicator color={colors.primary} /> : error || !songs.length ?
            <Text style={styles.message}>{error || "No audio recommendations for this category."}</Text> :
            <RecommendedSongsList tracks={songs} onSelectTrack={(track) => playTrack(track, songs)} onPressMore={setOptions} />}
          {playlists.length ? <AlbumsPlaylistsSection items={playlists.map((p) => ({ id: p.id, title: p.name, subtitle: p.tracks.length + " songs", artwork: p.tracks[0]?.artwork ?? require("@/assets/images/stitch/artwork_2.jpg") }))}
            onSelectItem={(item) => router.push({ pathname: "/tabs/library", params: { playlistId: item.id } })} /> :
            <Pressable onPress={() => router.push("/tabs/library")}><Text style={styles.heading}>Your playlists</Text><Text style={styles.message}>Create your first playlist in Library.</Text></Pressable>}
        </ScrollView>
      </View>
      <TrackActionsSheet track={options} onClose={() => setOptions(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  message: { ...typography.bodyMd, color: colors.onSurfaceVariant, marginHorizontal: spacing.pageMargin, marginTop: 8 },
  heading: { ...typography.headlineMd, color: colors.onSurface, marginHorizontal: spacing.pageMargin },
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
