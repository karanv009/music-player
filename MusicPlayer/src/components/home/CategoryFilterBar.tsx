import React from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import type { Category } from "@/data/home";
import { colors, radii, spacing, typography } from "@/theme/tokens";

interface CategoryFilterBarProps {
  categories: Category[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function CategoryFilterBar({
  categories,
  selectedId,
  onSelect,
}: CategoryFilterBarProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {categories.map((category) => {
        const isActive = category.id === selectedId;
        return (
          <Pressable
            key={category.id}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            onPress={() => onSelect(category.id)}
            style={({ pressed }) => [
              styles.chip,
              isActive ? styles.chipActive : styles.chipInactive,
              pressed && !isActive && styles.chipInactivePressed,
            ]}
          >
            <Text
              style={[
                styles.chipLabel,
                isActive ? styles.chipLabelActive : styles.chipLabelInactive,
              ]}
            >
              {category.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: spacing.pageMargin,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterSm,
  },
  chip: {
    height: 36,
    paddingHorizontal: spacing.gutterLg,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: colors.primaryContainer,
  },
  chipInactive: {
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  chipInactivePressed: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  chipLabel: {
    ...typography.labelLg,
  },
  chipLabelActive: {
    color: colors.onPrimaryContainer,
  },
  chipLabelInactive: {
    color: colors.onSurface,
  },
});
