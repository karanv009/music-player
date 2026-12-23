import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { StatusBar } from "expo-status-bar";
import { AlbumsPlaylistsSection } from "@/components/home/AlbumsPlaylistsSection";
import { RecentlyPlayedGrid } from "@/components/home/RecentlyPlayedGrid";
import { RecommendedSongsList } from "@/components/home/RecommendedSongsList";
import { useLibrary } from "@/context/LibraryContext";
import { TrackActionsSheet } from "@/components/TrackActionsSheet";
import { searchMusic } from "@/services/musicApi";
import type { Track } from "@/data/home";
import { useLibraryCommands } from "@/context/PlayerContext";
import { HOME_FEED } from "@/data/home";
import { colors, radii, spacing, typography } from "@/theme/tokens";

export default function HomeFeed({openPlaylist}:{openPlaylist:(id?:string)=>void}) {
  const selectedCategoryId: string = "all";
  const { playTrack } = useLibraryCommands();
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
    <View style={styles.safeArea}>
      <StatusBar style="light" />

      <View style={styles.container}>
        

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {storageError && <Text style={styles.message}>{storageError}</Text>}
          {recent.length ? <RecentlyPlayedGrid tracks={recent.slice(0, 6)} onSelectTrack={(track) => playTrack(track, recent)} /> :
            <View><Text style={styles.heading}>Recently played</Text><Text style={styles.message}>Songs you play will appear here.</Text></View>}
          {loading ? <ActivityIndicator color={colors.primary} /> : error || !songs.length ?
            <Text style={styles.message}>{error || "No recommendations available."}</Text> :
            <RecommendedSongsList tracks={songs} onSelectTrack={(track) => playTrack(track, songs)} onPressMore={setOptions} />}
          {playlists.length ? <AlbumsPlaylistsSection items={playlists.map((p) => ({ id: p.id, title: p.name, subtitle: p.tracks.length + " songs", artwork: p.tracks[0]?.artwork ?? require("@/assets/images/stitch/artwork_2.jpg") }))}
            onSelectItem={(item) => openPlaylist(item.id)} /> :
            <Pressable onPress={() => openPlaylist()}><Text style={styles.heading}>Your playlists</Text><Text style={styles.message}>Create your first playlist.</Text></Pressable>}
        </ScrollView>
      </View>
      {options ? <TrackActionsSheet track={options} onClose={() => setOptions(null)} /> : null}
    </View>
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
    paddingTop: spacing.gutterMd,
    paddingBottom: 168,
    gap: spacing.section,
  },
});
