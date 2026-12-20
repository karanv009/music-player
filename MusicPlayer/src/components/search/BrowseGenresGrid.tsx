import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { GenreMoodItem } from "@/data/search";
import { colors, radii, spacing, typography } from "@/theme/tokens";

interface BrowseGenresGridProps {
  genres: GenreMoodItem[];
  onSelectGenre: (genre: GenreMoodItem) => void;
}

export function BrowseGenresGrid({
  genres,
  onSelectGenre,
}: BrowseGenresGridProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Browse by genre & mood</Text>

      <View style={styles.grid}>
        {genres.map((genre) => {
          const cardContent = (
            <>
              <View style={styles.textColumn}>
                <Text
                  style={[
                    styles.title,
                    genre.featured && styles.titleFeatured,
                  ]}
                  numberOfLines={1}
                >
                  {genre.title}
                </Text>
                <Text style={styles.subtitle} numberOfLines={1}>
                  {genre.subtitle}
                </Text>
              </View>
              <Image
                source={genre.artwork}
                style={styles.artwork}
                resizeMode="cover"
              />
            </>
          );

          if (genre.featured) {
            return (
              <Pressable
                key={genre.id}
                accessibilityRole="button"
                accessibilityLabel={`${genre.title}, ${genre.subtitle}`}
                onPress={() => onSelectGenre(genre)}
                style={({ pressed }) => [
                  styles.cardWrapper,
                  pressed && styles.cardFeaturedPressed,
                ]}
              >
                <LinearGradient
                  colors={[
                    colors.primaryContainer,
                    colors.genreBurgundyMid,
                    colors.surfaceContainerLow,
                  ]}
                  locations={[0, 0.65, 1]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.cardInner}
                >
                  {cardContent}
                </LinearGradient>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={genre.id}
              accessibilityRole="button"
              accessibilityLabel={`${genre.title}, ${genre.subtitle}`}
              onPress={() => onSelectGenre(genre)}
              style={({ pressed }) => [
                styles.cardWrapper,
                styles.cardStandard,
                pressed && styles.cardStandardPressed,
              ]}
            >
              <View style={styles.cardInner}>{cardContent}</View>
            </Pressable>
          );
        })}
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
    gap: spacing.gutterMd,
  },
  cardWrapper: {
    width: "48.2%",
    flexGrow: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    overflow: "hidden",
  },
  cardStandard: {
    backgroundColor: colors.surfaceContainerLow,
  },
  cardStandardPressed: {
    backgroundColor: colors.surfaceContainer,
  },
  cardFeaturedPressed: {
    opacity: 0.95,
  },
  cardInner: {
    padding: spacing.gutterMd,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.gutterSm,
  },
  textColumn: {
    flex: 1,
    minWidth: 0,
    gap: spacing.gutterXs,
  },
  title: {
    ...typography.titleSm,
    color: colors.onSurface,
  },
  titleFeatured: {
    color: colors.onPrimaryContainer,
  },
  subtitle: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
  artwork: {
    width: 48,
    height: 48,
    borderRadius: radii.default,
  },
});
