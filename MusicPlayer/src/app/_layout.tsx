import { Stack } from "expo-router";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LibraryProvider } from "@/context/LibraryContext";
import { PlayerProvider } from "@/context/PlayerContext";
import { VideoSessionProvider } from "@/context/VideoSessionContext";
import VideoDock from "@/components/video/VideoDock";
import { colors } from "@/theme/tokens";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LibraryProvider>
        <VideoSessionProvider>
          <PlayerProvider>
            <View style={{ flex: 1, backgroundColor: colors.surface }}>
              <VideoDock />
              <View style={{ flex: 1 }}>
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="tabs" />
                  <Stack.Screen name="videos" />
                  <Stack.Screen name="settings" />
                  <Stack.Screen
                    name="player"
                    options={{ presentation: "card", animation: "slide_from_bottom" }}
                  />
                </Stack>
              </View>
            </View>
          </PlayerProvider>
        </VideoSessionProvider>
      </LibraryProvider>
    </SafeAreaProvider>
  );
}
