import React from "react";
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, spacing, typography } from "@/theme/tokens";

interface HomeHeaderProps {
  greeting: string;
  avatarSource: ImageSourcePropType;
  onPressSettings?: () => void;
  onPressProfile?: () => void;
}

export function HomeHeader({
  greeting,
  avatarSource,
  onPressSettings,
  onPressProfile,
}: HomeHeaderProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.greeting} numberOfLines={1}>
        {greeting}
      </Text>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          onPress={onPressSettings}
          style={({ pressed }) => [
            styles.iconButton,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="settings-outline" size={20} color={colors.onSurface} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open library"
          onPress={onPressProfile}
          style={({ pressed }) => [
            styles.avatarButton,
            pressed && styles.pressedOpacity,
          ]}
        >
          <Image
            source={avatarSource}
            style={styles.avatarImage}
            resizeMode="cover"
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterSm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.gutterMd,
  },
  greeting: {
    ...typography.displayLgMobile,
    color: colors.onSurface,
    flexShrink: 1,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterSm,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarButton: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  pressed: {
    transform: [{ scale: 0.95 }],
    backgroundColor: colors.surfaceContainerHigh,
  },
  pressedOpacity: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
});
