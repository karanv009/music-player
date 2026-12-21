import React, { useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  usePlayer,
  type SleepTimerOption,
} from "@/context/PlayerContext";
import { colors, radii, spacing, typography } from "@/theme/tokens";

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const SLEEP_OPTIONS: { value: SleepTimerOption; label: string }[] = [
  { value: "Off", label: "Off" },
  { value: "15m", label: "15 minutes" },
  { value: "30m", label: "30 minutes" },
  { value: "45m", label: "45 minutes" },
  { value: "Track", label: "End of track" },
];

export default function NowPlayingScreen() {
  const router = useRouter();
  const {
    queue,
    currentTrack,
    isPlaying,
    progress,
    elapsedSeconds,
    durationSeconds,
    isShuffle,
    repeatMode,
    sleepTimer,
    isCurrentFavorite,
    playTrack,
    togglePlayPause,
    nextTrack,
    prevTrack,
    seekToRatio,
    toggleShuffle,
    cycleRepeatMode,
    toggleFavorite,
    setSleepTimer,
  } = usePlayer();

  const [scrubberWidth, setScrubberWidth] = useState(1);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [sleepSheetOpen, setSleepSheetOpen] = useState(false);
  const [queueSheetOpen, setQueueSheetOpen] = useState(false);

  const handleScrub = (event: GestureResponderEvent) => {
    if (!Number.isFinite(scrubberWidth) || scrubberWidth <= 0) return;
    const native = event.nativeEvent as GestureResponderEvent["nativeEvent"] & {
      offsetX?: number;
    };
    const x =
      typeof native.locationX === "number" && Number.isFinite(native.locationX)
        ? native.locationX
        : typeof native.offsetX === "number" && Number.isFinite(native.offsetX)
        ? native.offsetX
        : null;
    if (x === null) return;
    seekToRatio(x / scrubberWidth);
  };

  const progressPct = `${Math.round(progress * 100)}%` as const;
  const remainingSeconds = Math.max(0, durationSeconds - elapsedSeconds);
  const isSleepActive = sleepTimer !== "Off";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar style="light" />

      <View style={styles.root}>
        {/* Atmospheric Burgundy-to-Charcoal Gradient Canvas */}
        <LinearGradient
          pointerEvents="none"
          colors={["#520416", "#2C0610", "#1C1B1C", "#141314"]}
          locations={[0, 0.36, 0.72, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Diagonal Window-Light Shaft Overlay */}
        <LinearGradient
          pointerEvents="none"
          colors={[
            "rgba(255, 224, 225, 0.10)",
            "rgba(109, 0, 26, 0.12)",
            "rgba(20, 19, 20, 0.18)",
          ]}
          locations={[0, 0.34, 0.82]}
          start={{ x: 0.9, y: 0 }}
          end={{ x: 0.1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Top Safe Area & Minimal Navigation */}
        <View style={styles.header}>
          <View style={styles.sheetHandleRow}>
            <View style={styles.sheetHandle} />
          </View>

          <View style={styles.navRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Collapse player"
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace("/tabs");
                }
              }}
              style={({ pressed }) => [
                styles.navIconButton,
                pressed && styles.navIconPressed,
              ]}
            >
              <Ionicons
                name="chevron-down"
                size={24}
                color={colors.onSurface}
              />
            </Pressable>

            <Text style={styles.headerLabel}>NOW PLAYING</Text>

            <View style={styles.moreWrapper}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="More options"
                onPress={() => setMoreMenuOpen((prev) => !prev)}
                style={({ pressed }) => [
                  styles.navIconButton,
                  pressed && styles.navIconPressed,
                ]}
              >
                <Ionicons
                  name="ellipsis-vertical"
                  size={20}
                  color={colors.onSurface}
                />
              </Pressable>

              {moreMenuOpen && (
                <View style={styles.moreMenu}>
                  <Pressable
                    onPress={() => setMoreMenuOpen(false)}
                    style={({ pressed }) => [
                      styles.moreMenuItem,
                      pressed && styles.menuItemPressed,
                    ]}
                  >
                    <Ionicons
                      name="disc-outline"
                      size={18}
                      color={colors.onSurfaceVariant}
                    />
                    <Text style={styles.moreMenuText}>Go to album</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setMoreMenuOpen(false)}
                    style={({ pressed }) => [
                      styles.moreMenuItem,
                      pressed && styles.menuItemPressed,
                    ]}
                  >
                    <Ionicons
                      name="person-outline"
                      size={18}
                      color={colors.onSurfaceVariant}
                    />
                    <Text style={styles.moreMenuText}>Go to artist</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setMoreMenuOpen(false)}
                    style={({ pressed }) => [
                      styles.moreMenuItem,
                      pressed && styles.menuItemPressed,
                    ]}
                  >
                    <Ionicons
                      name="stats-chart"
                      size={18}
                      color={colors.onSurfaceVariant}
                    />
                    <Text style={styles.moreMenuText}>Lossless · 24-bit</Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Central Focal Point: Recessed Arch Artwork Sleeve */}
        <View style={styles.sleeveStage}>
          <LinearGradient
            colors={["#342126", "#22181B", "#161314"]}
            locations={[0, 0.48, 1]}
            start={{ x: 0.85, y: 0 }}
            end={{ x: 0.15, y: 1 }}
            style={styles.sleeveCard}
          >
            <LinearGradient
              pointerEvents="none"
              colors={[
                "rgba(15, 14, 15, 0.22)",
                "rgba(255, 224, 225, 0.12)",
                "rgba(0, 0, 0, 0)",
              ]}
              locations={[0, 0.35, 0.78]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            <Text style={styles.sleeveTopTag}>VESPER · EDITION I</Text>

            <View style={styles.ovalWindow}>
              <Image
                source={currentTrack.artwork}
                style={styles.ovalImage}
                resizeMode="cover"
              />
              <View pointerEvents="none" style={styles.ovalInnerRing} />
            </View>

            <Text style={styles.sleeveBottomTag} numberOfLines={1}>
              {currentTrack.album ?? "Nocturne Sessions"}
            </Text>
          </LinearGradient>
        </View>

        {/* Bottom Playback & Utility Controls */}
        <View style={styles.controlsSection}>
          {/* Track Title, Artist & Favourite */}
          <View style={styles.trackMetaRow}>
            <View style={styles.trackTextColumn}>
              <Text style={styles.trackTitle} numberOfLines={1}>
                {currentTrack.title}
              </Text>
              <Text style={styles.trackArtist} numberOfLines={1}>
                {currentTrack.artist}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                isCurrentFavorite
                  ? "Remove from favourites"
                  : "Add to favourites"
              }
              accessibilityState={{ selected: isCurrentFavorite }}
              onPress={toggleFavorite}
              style={({ pressed }) => [
                styles.favButton,
                pressed && styles.navIconPressed,
              ]}
            >
              <Ionicons
                name={isCurrentFavorite ? "heart" : "heart-outline"}
                size={24}
                color={
                  isCurrentFavorite ? colors.primary : colors.onSurfaceVariant
                }
              />
            </Pressable>
          </View>

          {/* Interactive Progress Scrubber */}
          <View style={styles.scrubberBlock}>
            <Pressable
              accessibilityRole="adjustable"
              accessibilityLabel="Playback progress"
              onLayout={(e) => setScrubberWidth(e.nativeEvent.layout.width)}
              onPress={handleScrub}
              style={styles.scrubberHitArea}
            >
              <View style={styles.scrubberTrack}>
                <LinearGradient
                  colors={["#9C2B42", colors.primary]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={[styles.scrubberFill, { width: progressPct }]}
                >
                  <View style={styles.scrubberThumb} />
                </LinearGradient>
              </View>
            </Pressable>

            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{formatTime(elapsedSeconds)}</Text>
              <Text style={styles.timeText}>
                -{formatTime(remainingSeconds)}
              </Text>
            </View>
          </View>

          {/* Primary Transport Row */}
          <View style={styles.transportRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Toggle shuffle"
              accessibilityState={{ selected: isShuffle }}
              onPress={toggleShuffle}
              style={({ pressed }) => [
                styles.modeButton,
                pressed && styles.navIconPressed,
              ]}
            >
              <Ionicons
                name="shuffle"
                size={22}
                color={isShuffle ? colors.primary : colors.onSurfaceVariant}
              />
              {isShuffle && <View style={styles.activeDot} />}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous track"
              onPress={prevTrack}
              style={({ pressed }) => [
                styles.skipButton,
                pressed && styles.navIconPressed,
              ]}
            >
              <Ionicons
                name="play-skip-back"
                size={28}
                color={colors.onSurface}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? "Pause" : "Play"}
              onPress={togglePlayPause}
              style={({ pressed }) => [
                styles.playPauseButton,
                pressed && styles.playPausePressed,
              ]}
            >
              <Ionicons
                name={isPlaying ? "pause" : "play"}
                size={32}
                color={colors.surface}
                style={!isPlaying ? styles.playIconOffset : undefined}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next track"
              onPress={nextTrack}
              style={({ pressed }) => [
                styles.skipButton,
                pressed && styles.navIconPressed,
              ]}
            >
              <Ionicons
                name="play-skip-forward"
                size={28}
                color={colors.onSurface}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Repeat mode: ${repeatMode}`}
              accessibilityState={{ selected: repeatMode !== "off" }}
              onPress={cycleRepeatMode}
              style={({ pressed }) => [
                styles.modeButton,
                pressed && styles.navIconPressed,
              ]}
            >
              <Ionicons
                name="repeat"
                size={22}
                color={
                  repeatMode !== "off"
                    ? colors.primary
                    : colors.onSurfaceVariant
                }
              />
              {repeatMode === "one" && (
                <Text style={styles.repeatOneBadge}>1</Text>
              )}
              {repeatMode !== "off" && <View style={styles.activeDot} />}
            </Pressable>
          </View>

          {/* Bottom Utility Controls */}
          <View style={styles.utilityRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sleep timer"
              onPress={() => setSleepSheetOpen(true)}
              style={({ pressed }) => [
                styles.utilityButton,
                pressed && styles.navIconPressed,
              ]}
            >
              <Ionicons
                name="moon-outline"
                size={18}
                color={isSleepActive ? colors.primary : colors.onSurfaceVariant}
              />
              <Text
                style={[
                  styles.utilityLabel,
                  isSleepActive && styles.utilityLabelActive,
                ]}
              >
                {isSleepActive ? sleepTimer : "Sleep"}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Playback queue"
              onPress={() => setQueueSheetOpen(true)}
              style={({ pressed }) => [
                styles.utilityButton,
                pressed && styles.navIconPressed,
              ]}
            >
              <Text style={styles.utilityLabel}>Up Next</Text>
              <Ionicons
                name="list"
                size={18}
                color={colors.onSurfaceVariant}
              />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Sleep Timer Sheet */}
      <Modal
        visible={sleepSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSleepSheetOpen(false)}
      >
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setSleepSheetOpen(false)}
        >
          <Pressable style={styles.sheetContainer} onPress={() => {}}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Sleep Timer</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close sleep timer"
                onPress={() => setSleepSheetOpen(false)}
                style={styles.sheetCloseButton}
              >
                <Ionicons
                  name="close"
                  size={22}
                  color={colors.onSurfaceVariant}
                />
              </Pressable>
            </View>

            <View style={styles.sheetBody}>
              {SLEEP_OPTIONS.map((opt) => {
                const selected = sleepTimer === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => {
                      setSleepTimer(opt.value);
                      setSleepSheetOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.sleepOption,
                      selected && styles.sleepOptionSelected,
                      pressed && styles.menuItemPressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sleepOptionText,
                        selected && styles.sleepOptionTextSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Playback Queue Sheet */}
      <Modal
        visible={queueSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setQueueSheetOpen(false)}
      >
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setQueueSheetOpen(false)}
        >
          <Pressable
            style={[styles.sheetContainer, styles.queueSheetMaxHeight]}
            onPress={() => {}}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Up Next</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close queue"
                onPress={() => setQueueSheetOpen(false)}
                style={styles.sheetCloseButton}
              >
                <Ionicons
                  name="close"
                  size={22}
                  color={colors.onSurfaceVariant}
                />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.queueListContent}
            >
              {queue.map((track) => {
                const active = track.id === currentTrack.id;
                return (
                  <Pressable
                    key={track.id}
                    onPress={() => {
                      playTrack(track);
                      setQueueSheetOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.queueRow,
                      active && styles.queueRowActive,
                      pressed && styles.menuItemPressed,
                    ]}
                  >
                    <Image
                      source={track.artwork}
                      style={styles.queueArt}
                      resizeMode="cover"
                    />
                    <View style={styles.queueMeta}>
                      <Text
                        style={[
                          styles.queueTitle,
                          active && styles.queueTitleActive,
                        ]}
                        numberOfLines={1}
                      >
                        {track.title}
                      </Text>
                      <Text style={styles.queueArtist} numberOfLines={1}>
                        {track.artist}
                      </Text>
                    </View>
                    <Text style={styles.queueDuration}>{track.duration}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  root: {
    flex: 1,
    justifyContent: "space-between",
    overflow: "hidden",
    backgroundColor: colors.surface,
  },
  header: {
    paddingTop: spacing.gutterSm,
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterXs,
    zIndex: 20,
  },
  sheetHandleRow: {
    alignItems: "center",
    paddingVertical: spacing.gutterXs,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: radii.full,
    backgroundColor: colors.outline,
    opacity: 0.45,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  navIconButton: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  navIconPressed: {
    backgroundColor: "rgba(43, 41, 43, 0.4)",
    transform: [{ scale: 0.95 }],
  },
  headerLabel: {
    ...typography.labelSm,
    letterSpacing: 1.6,
    color: colors.onSurfaceVariant,
  },
  moreWrapper: {
    position: "relative",
  },
  moreMenu: {
    position: "absolute",
    right: 0,
    top: 48,
    width: 192,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingVertical: spacing.gutterXs,
    zIndex: 30,
    elevation: 10,
  },
  moreMenuItem: {
    paddingHorizontal: spacing.gutterLg,
    paddingVertical: spacing.gutterSm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterMd,
  },
  moreMenuText: {
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  menuItemPressed: {
    backgroundColor: colors.surfaceContainerHighest,
  },
  sleeveStage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.gutterXl,
    paddingVertical: spacing.gutterMd,
  },
  sleeveCard: {
    width: 288,
    borderRadius: radii.lg,
    padding: spacing.gutterXl,
    borderWidth: 1,
    borderColor: "rgba(49, 48, 49, 0.7)",
    alignItems: "center",
    gap: spacing.gutterMd,
    overflow: "hidden",
    elevation: 18,
    shadowColor: "#000000",
    shadowOffset: { width: -8, height: 20 },
    shadowOpacity: 0.65,
    shadowRadius: 24,
  },
  sleeveTopTag: {
    ...typography.labelSm,
    letterSpacing: 1.6,
    color: colors.onSurfaceVariant,
    opacity: 0.8,
    textAlign: "center",
  },
  ovalWindow: {
    width: 192,
    height: 240,
    borderRadius: radii.full,
    overflow: "hidden",
    backgroundColor: colors.surfaceContainerLowest,
  },
  ovalImage: {
    width: "100%",
    height: "100%",
  },
  ovalInnerRing: {
    ...StyleSheet.absoluteFill,
    borderRadius: radii.full,
    borderWidth: 2,
    borderColor: "rgba(0, 0, 0, 0.45)",
  },
  sleeveBottomTag: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
    opacity: 0.75,
    textAlign: "center",
  },
  controlsSection: {
    paddingHorizontal: spacing.gutterXl,
    paddingBottom: spacing.gutterXl,
    paddingTop: spacing.gutterSm,
    gap: spacing.gutterLg,
  },
  trackMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.gutterMd,
  },
  trackTextColumn: {
    flex: 1,
    minWidth: 0,
    gap: spacing.gutterXs,
  },
  trackTitle: {
    ...typography.headlineLg,
    color: colors.onSurface,
  },
  trackArtist: {
    ...typography.bodyMd,
    color: colors.onSurfaceVariant,
  },
  favButton: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  scrubberBlock: {
    gap: spacing.gutterXs,
  },
  scrubberHitArea: {
    height: 28,
    justifyContent: "center",
  },
  scrubberTrack: {
    width: "100%",
    height: 4,
    borderRadius: radii.full,
    backgroundColor: "rgba(244, 239, 240, 0.15)",
  },
  scrubberFill: {
    height: "100%",
    borderRadius: radii.full,
    justifyContent: "center",
    alignItems: "flex-end",
  },
  scrubberThumb: {
    width: 12,
    height: 12,
    borderRadius: radii.full,
    backgroundColor: colors.onSurface,
    transform: [{ translateX: 6 }],
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  timeText: {
    ...typography.monoSm,
    color: colors.onSurfaceVariant,
    fontVariant: ["tabular-nums"],
  },
  transportRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.gutterXs,
  },
  modeButton: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    position: "absolute",
    bottom: 6,
  },
  repeatOneBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    fontSize: 9,
    fontWeight: "700",
    color: colors.primary,
  },
  skipButton: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  playPauseButton: {
    width: 64,
    height: 64,
    borderRadius: radii.full,
    backgroundColor: colors.onSurface,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
  },
  playPausePressed: {
    opacity: 0.92,
    transform: [{ scale: 0.95 }],
  },
  playIconOffset: {
    marginLeft: 3,
  },
  utilityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.gutterXs,
  },
  utilityButton: {
    height: 44,
    paddingHorizontal: spacing.gutterSm,
    borderRadius: radii.full,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterXs,
  },
  utilityLabel: {
    ...typography.labelSm,
    color: colors.onSurfaceVariant,
  },
  utilityLabelActive: {
    color: colors.primary,
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15, 14, 15, 0.75)",
  },
  sheetContainer: {
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    backgroundColor: colors.surfaceContainerLow,
    borderTopWidth: 1,
    borderColor: colors.outlineVariant,
    padding: spacing.gutterXl,
    gap: spacing.gutterMd,
  },
  queueSheetMaxHeight: {
    maxHeight: "70%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetTitle: {
    ...typography.headlineMd,
    color: colors.onSurface,
  },
  sheetCloseButton: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetBody: {
    gap: spacing.gutterXs,
  },
  sleepOption: {
    paddingHorizontal: spacing.gutterMd,
    paddingVertical: spacing.gutterMd,
    borderRadius: radii.md,
  },
  sleepOptionSelected: {
    backgroundColor: "rgba(109, 0, 26, 0.4)",
  },
  sleepOptionText: {
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  sleepOptionTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  queueListContent: {
    gap: spacing.gutterSm,
  },
  queueRow: {
    padding: spacing.gutterSm,
    borderRadius: radii.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.gutterMd,
  },
  queueRowActive: {
    backgroundColor: "rgba(109, 0, 26, 0.4)",
  },
  queueArt: {
    width: 44,
    height: 44,
    borderRadius: radii.default,
  },
  queueMeta: {
    flex: 1,
    minWidth: 0,
  },
  queueTitle: {
    ...typography.titleSm,
    color: colors.onSurface,
  },
  queueTitleActive: {
    color: colors.primary,
  },
  queueArtist: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
  queueDuration: {
    ...typography.monoSm,
    color: colors.onSurfaceVariant,
    fontVariant: ["tabular-nums"],
  },
});
