import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { BrowseGenresGrid } from "@/components/search/BrowseGenresGrid";
import { RecentSearchesSection } from "@/components/search/RecentSearchesSection";
import { SearchBar } from "@/components/search/SearchBar";
import { SearchResultsView } from "@/components/search/SearchResultsView";
import { usePlayer } from "@/context/PlayerContext";
import {
  SEARCH_DATA,
  type GenreMoodItem,
  type RecentSearchItem,
} from "@/data/search";
import { colors, spacing, typography } from "@/theme/tokens";

export default function SearchScreen() {
  const [query, setQuery] = useState("");
  const [recentItems, setRecentItems] = useState<RecentSearchItem[]>(
    SEARCH_DATA.recentSearches
  );
  const [selectedFilterId, setSelectedFilterId] = useState<string>(
    SEARCH_DATA.resultFilters[0].id
  );
  const { currentTrack, playTrack } = usePlayer();

  const isSearching = query.trim().length > 0;

  const filteredResults = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return [];
    }
    const matches = SEARCH_DATA.resultsCatalog.filter(
      (track) =>
        track.title.toLowerCase().includes(normalized) ||
        track.artist.toLowerCase().includes(normalized)
    );
    return matches.length > 0 ? matches : SEARCH_DATA.resultsCatalog;
  }, [query]);

  const handleSelectRecent = (item: RecentSearchItem) => {
    setQuery(item.query);
  };

  const handleRemoveRecent = (id: string) => {
    setRecentItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllRecent = () => {
    setRecentItems([]);
  };

  const handleSelectGenre = (genre: GenreMoodItem) => {
    setQuery(genre.title);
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
              onChangeText={setQuery}
              onClear={() => setQuery("")}
              active={isSearching}
            />
          </View>

          {isSearching ? (
            <SearchResultsView
              filters={SEARCH_DATA.resultFilters}
              selectedFilterId={selectedFilterId}
              onSelectFilter={setSelectedFilterId}
              results={filteredResults}
              currentTrackId={currentTrack.id}
              onSelectTrack={playTrack}
            />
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
  heading: {
    ...typography.displayLgMobile,
    color: colors.onSurface,
  },
});
