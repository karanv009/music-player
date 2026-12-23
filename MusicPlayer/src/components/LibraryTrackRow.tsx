import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Track } from "@/data/home";
import { colors, radii, typography } from "@/theme/tokens";

type LibraryTrackRowProps = {
  track: Track;
  onPress: () => void;
  onMore?: () => void;
};

export function LibraryTrackRow({ track, onPress, onMore }: LibraryTrackRowProps) {
  const artist = track.artist.trim() || "Unknown artist";
  const duration = track.duration.trim();
  const details = [artist, duration && duration !== "—" ? duration : ""].filter(Boolean).join(" · ");
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={track.title + ", " + details}
        onPress={onPress}
        style={({ pressed }) => [styles.song, pressed && styles.pressed]}
      >
        <Image source={track.artwork} style={styles.artwork} resizeMode="cover" />
        <View style={styles.text}>
          <Text numberOfLines={1} style={styles.title}>{track.title}</Text>
          <Text numberOfLines={1} style={styles.details}>{details}</Text>
        </View>
      </Pressable>
      {onMore && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"More options for " + track.title}
          onPress={onMore}
          style={({ pressed }) => [styles.more, pressed && styles.morePressed]}
        >
          <Ionicons name="ellipsis-vertical" size={22} color={colors.onSurfaceVariant} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 3,
    minHeight: 68,
  },
  song: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  artwork: {
    width: 62,
    height: 62,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceContainerHigh,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  title: {
    ...typography.titleMd,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "700",
    color: colors.onSurface,
  },
  details: {
    ...typography.bodyMd,
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
  },
  more: {
    width: 44,
    minHeight: 48,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  morePressed: { backgroundColor: colors.surfaceContainerHigh },
  pressed: { opacity: 0.72 },
});
