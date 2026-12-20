import React, { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, spacing, typography } from "@/theme/tokens";

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
  placeholder?: string;
  active?: boolean;
}

export function SearchBar({
  value,
  onChangeText,
  onClear,
  placeholder = "Songs, artists, or albums",
  active = false,
}: SearchBarProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View
      style={[
        styles.container,
        isFocused && styles.containerFocused,
      ]}
    >
      <Ionicons
        name="search"
        size={20}
        color={active || isFocused ? colors.onSurface : colors.onSurfaceVariant}
      />

      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.onSurfaceVariant}
        accessibilityLabel="Search songs, artists, or albums"
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        style={styles.input}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Clear search"
        onPress={onClear}
        style={({ pressed }) => [
          styles.clearButton,
          pressed && styles.clearPressed,
        ]}
      >
        <Ionicons name="close" size={20} color={colors.onSurfaceVariant} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 48,
    paddingHorizontal: spacing.gutterMd,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterSm,
  },
  containerFocused: {
    borderColor: colors.primary,
  },
  input: {
    flex: 1,
    minWidth: 0,
    ...typography.bodyMd,
    color: colors.onSurface,
    paddingVertical: 0,
  },
  clearButton: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  clearPressed: {
    backgroundColor: colors.surfaceContainerHigh,
  },
});
