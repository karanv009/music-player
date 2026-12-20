import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { RecentSearchItem } from "@/data/search";
import { colors, radii, spacing, typography } from "@/theme/tokens";

interface RecentSearchesSectionProps {
  items: RecentSearchItem[];
  onSelectItem: (item: RecentSearchItem) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
}

export function RecentSearchesSection({
  items,
  onSelectItem,
  onRemoveItem,
  onClearAll,
}: RecentSearchesSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Recent searches</Text>

        {items.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear all recent searches"
            onPress={onClearAll}
            style={({ pressed }) => [
              styles.clearAllButton,
              pressed && styles.pressedOpacity,
            ]}
          >
            <Text style={styles.clearAllLabel}>Clear all</Text>
          </Pressable>
        )}
      </View>

      {items.length === 0 ? (
        <Text style={styles.emptyState}>No recent searches.</Text>
      ) : (
        <View style={styles.listContainer}>
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (
              <View
                key={item.id}
                style={[styles.row, !isLast && styles.rowDivider]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}, ${item.subtitle}`}
                  onPress={() => onSelectItem(item)}
                  style={({ pressed }) => [
                    styles.itemButton,
                    pressed && styles.pressedOpacity,
                  ]}
                >
                  <Image
                    source={item.artwork}
                    style={[
                      styles.artwork,
                      item.isArtist && styles.artworkCircle,
                    ]}
                    resizeMode="cover"
                  />
                  <View style={styles.textColumn}>
                    <Text style={styles.title} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.subtitle} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.title} from recent searches`}
                  onPress={() => onRemoveItem(item.id)}
                  style={({ pressed }) => [
                    styles.removeButton,
                    pressed && styles.removePressed,
                  ]}
                >
                  <Ionicons
                    name="close"
                    size={20}
                    color={colors.onSurfaceVariant}
                  />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterMd,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.gutterMd,
  },
  heading: {
    ...typography.headlineMd,
    color: colors.onSurface,
  },
  clearAllButton: {
    minHeight: 44,
    paddingHorizontal: spacing.gutterSm,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  clearAllLabel: {
    ...typography.labelLg,
    color: colors.primary,
  },
  emptyState: {
    ...typography.bodyMd,
    color: colors.onSurfaceVariant,
    paddingVertical: spacing.gutterMd,
  },
  listContainer: {
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: spacing.gutterSm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.gutterMd,
    paddingVertical: spacing.gutterSm,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  itemButton: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterMd,
  },
  artwork: {
    width: 44,
    height: 44,
    borderRadius: radii.default,
  },
  artworkCircle: {
    borderRadius: radii.full,
  },
  textColumn: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...typography.titleSm,
    color: colors.onSurface,
  },
  subtitle: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
  removeButton: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  removePressed: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  pressedOpacity: {
    opacity: 0.8,
  },
});
