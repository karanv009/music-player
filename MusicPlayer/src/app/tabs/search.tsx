import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { BrowseGenresGrid } from "@/components/search/BrowseGenresGrid";
import { RecentSearchesSection } from "@/components/search/RecentSearchesSection";
import { SearchBar } from "@/components/search/SearchBar";
import { SearchResultsView } from "@/components/search/SearchResultsView";
import { searchMusic, PROVIDER_LABELS } from "@/services/musicApi";
import type { Track } from "@/data/home";
import { useLibrary } from "@/context/LibraryContext";
import { openVideo, TrackActionsSheet } from "@/components/TrackActionsSheet";
import { usePlayer } from "@/context/PlayerContext";
import {
  SEARCH_DATA,
  type GenreMoodItem,
  type RecentSearchItem,
} from "@/data/search";
import { colors, spacing, typography } from "@/theme/tokens";

const FILTERS = [{ id: "all", label: "All" }, { id: "youtube", label: "YouTube" }, { id: "audius", label: "Audius" }, { id: "jamendo", label: "Jamendo" }];

export default function SearchScreen() {
  const [query, setQuery] = useState("");
  const { searches, recordSearch, removeSearch, clearSearches } = useLibrary();
  const recentItems: RecentSearchItem[] = searches.map((q) => ({ id: q, title: q, query: q, subtitle: "Search", isArtist: false, artwork: require("@/assets/images/stitch/artwork_2.jpg") }));
  const [options, setOptions] = useState<Track | null>(null);
  const [selectedFilterId, setSelectedFilterId] = useState<string>(
    "all"
  );
  const { currentTrack, playTrack, isPlaying, isLoading: playerLoading } = usePlayer();
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const isSearching = query.trim().length > 0;

  useEffect(() => {
    if (!query.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void searchMusic(query.trim(), controller.signal).then(({ tracks, providers }) => {
        if (controller.signal.aborted) return;
        setResults(tracks);
        if (tracks.length) recordSearch(query.trim());
        const missing = (Object.keys(PROVIDER_LABELS) as (keyof typeof PROVIDER_LABELS)[])
          .filter((name) => providers[name] !== "ok").map((name) => PROVIDER_LABELS[name]);
        if (missing.length) setWarning(`Unavailable: ${missing.join(", ")}. Showing other sources.`);
      }).catch(() => {
        if (!controller.signal.aborted) setSearchError("Unable to search. Check your backend connection and try again.");
      }).finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, recordSearch]);

  const changeQuery = (value: string) => {
    if (value === query) return;
    setQuery(value); setSelectedFilterId("all"); setResults([]); setSearchError(null); setWarning(null); setLoading(Boolean(value.trim()));
  };

  const filteredResults = selectedFilterId === "all" ? results :
    results.filter((track) => track.provider === selectedFilterId);

  const handleSelectRecent = (item: RecentSearchItem) => {
    changeQuery(item.query);
  };

  const handleRemoveRecent = (id: string) => {
    removeSearch(id);
  };

  const handleClearAllRecent = () => {
    clearSearches();
  };

  const handleSelectGenre = (genre: GenreMoodItem) => {
    changeQuery(genre.title);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style="light" />

      <View style={styles.container}>
        <LinearGradient
          pointerEvents="none"
          colors={[
            colors.searchGlowTop,
            colors.searchGlowMid,
            colors.ambientGlowEnd,
          ]}
          locations={[0, 0.45, 0.75]}
          start={{ x: 0.22, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.ambientGlow}
        />

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            isSearching && styles.scrollContentResults,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.header,
              isSearching ? styles.headerResults : styles.headerSearch,
            ]}
          >
            {!isSearching && <Text style={styles.heading}>Search</Text>}

            <SearchBar
              value={query}
              onChangeText={changeQuery}
              onClear={() => changeQuery("")}
              active={isSearching}
            />
          </View>

          {isSearching ? (
            <>
            {loading ? <ActivityIndicator color={colors.primary} accessibilityLabel="Searching songs" /> :
            searchError ? <Text style={styles.status}>{searchError}</Text> : (
            <>
            {warning && <Text style={styles.status}>{warning}</Text>}
            <SearchResultsView
              filters={FILTERS}
              selectedFilterId={selectedFilterId}
              onSelectFilter={setSelectedFilterId}
              results={filteredResults}
              currentTrackId={isPlaying || playerLoading ? currentTrack.id : ""}
              onSelectTrack={(track) => track.provider === "youtube" ? openVideo(track) : playTrack(track, filteredResults)}
              onPressMore={setOptions}
            />
            </>)}
            </>
          ) : (
            <>
              <RecentSearchesSection
                items={recentItems}
                onSelectItem={handleSelectRecent}
                onRemoveItem={handleRemoveRecent}
                onClearAll={handleClearAllRecent}
              />

              <BrowseGenresGrid
                genres={SEARCH_DATA.genres}
                onSelectGenre={handleSelectGenre}
              />
            </>
          )}
        </ScrollView>
      </View>
      <TrackActionsSheet track={options} onClose={() => setOptions(null)} />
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
    height: 288,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: spacing.gutterXl,
    paddingBottom: 168,
    gap: spacing.section,
  },
  scrollContentResults: {
    gap: spacing.gutterXl,
  },
  header: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterSm,
  },
  headerSearch: {
    gap: spacing.gutterLg,
  },
  headerResults: {
    gap: spacing.gutterMd,
  },
  status: { ...typography.bodyMd, color: colors.onSurfaceVariant, paddingHorizontal: spacing.pageMargin },
  heading: {
    ...typography.displayLgMobile,
    color: colors.onSurface,
  },
});
