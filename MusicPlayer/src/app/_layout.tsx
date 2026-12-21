import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LibraryProvider } from "@/context/LibraryContext";
import { PlayerProvider } from "@/context/PlayerContext";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LibraryProvider>
      <PlayerProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="tabs" />
          <Stack.Screen name="videos" />
          <Stack.Screen name="settings" />

          <Stack.Screen
            name="player"
            options={{
              presentation: "modal",
              animation: "slide_from_bottom",
            }}
          />
        </Stack>
      </PlayerProvider>
      </LibraryProvider>
    </SafeAreaProvider>
  );
}