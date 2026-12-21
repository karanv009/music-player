import { useState } from "react";
import { ScrollView, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Action } from "@/components/TrackActionsSheet";
import { useLibrary } from "@/context/LibraryContext";
import { colors, typography } from "@/theme/tokens";

export default function SettingsScreen() {
  const lib = useLibrary();
  const [confirm, setConfirm] = useState<"history" | "searches" | null>(null);
  return <SafeAreaView style={styles.root}>
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Action icon="arrow-back" label="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/tabs")} />
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.text}>Favorites, playlists and history are saved on this device. Audio streams from providers; songs are not downloaded.</Text>
      {lib.storageError && <Text style={styles.text}>{lib.storageError}</Text>}
      <Action icon="time-outline" label={"Clear listening history (" + lib.recent.length + ")"} onPress={() => setConfirm("history")} />
      <Action icon="search" label={"Clear search history (" + lib.searches.length + ")"} onPress={() => setConfirm("searches")} />
      {confirm && <>
        <Text style={styles.text}>Clear {confirm === "history" ? "listening" : "search"} history from this device?</Text>
        <Action label="Confirm" onPress={() => { if (confirm === "history") lib.clearHistory(); else lib.clearSearches(); setConfirm(null); }} />
        <Action label="Cancel" onPress={() => setConfirm(null)} />
      </>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.surface }, title: { ...typography.headlineLg, color: colors.onSurface }, text: { ...typography.bodyMd, color: colors.onSurfaceVariant } });
