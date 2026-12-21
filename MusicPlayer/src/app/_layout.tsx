import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PlayerProvider } from "@/context/PlayerContext";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PlayerProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="tabs" />
          <Stack.Screen name="video-test" />

          <Stack.Screen
            name="player"
            options={{
              presentation: "modal",
              animation: "slide_from_bottom",
            }}
          />
        </Stack>
      </PlayerProvider>
    </SafeAreaProvider>
  );
}