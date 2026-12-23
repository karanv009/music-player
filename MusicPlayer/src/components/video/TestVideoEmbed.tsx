import { useEffect, useMemo, useRef } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import WebView from "react-native-webview";
import { createPlayerPage, parsePlayerEvent, type VideoEmbedProps } from "./playerProtocol";
import { colors } from "@/theme/tokens";

export default function TestVideoEmbed({ width, height, videoId, autoplay, command, onEvent, onFailure }: VideoEmbedProps) {
  const webView = useRef<WebView<unknown>>(null);
  // EAS sets android.package / ios.bundleIdentifier in the installed app's config.
  // Use the real application ID, not someone else's hosted wrapper or identity.
  const appId = Platform.OS === "ios" ? Constants.expoConfig?.ios?.bundleIdentifier : Constants.expoConfig?.android?.package;
  const origin = appId && /^[A-Za-z0-9]+(?:[._-][A-Za-z0-9]+)+$/.test(appId) ? "https://" + appId.toLowerCase() : null;
  const source = useMemo(
    () => origin ? { html: createPlayerPage(videoId, origin, autoplay), baseUrl: origin + "/" } : null,
    [videoId, origin, autoplay]
  );

  useEffect(() => {
    if (command && source) {
      webView.current?.injectJavaScript("window.vesperVideoCommand && window.vesperVideoCommand(" + JSON.stringify(command) + "); true;");
    }
  }, [command, source]);

  if (!source) return <View style={[styles.missing, { width, height }]}>
    <Text style={styles.text}>The application ID is missing from your Expo app configuration. Open this video on YouTube.</Text>
  </View>;

  return <View style={{ width, height, backgroundColor: "#000" }}>
    <WebView<unknown>
      ref={webView}
      source={source}
      originWhitelist={["*"]}
      javaScriptEnabled
      domStorageEnabled
      allowsFullscreenVideo
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      allowFileAccess={false}
      scrollEnabled={false}
      style={styles.webView}
      onMessage={({ nativeEvent }) => {
        const event = parsePlayerEvent(nativeEvent.data);
        if (event) onEvent(event);
      }}
      onError={({ nativeEvent }) => onFailure(nativeEvent.description || "Could not load the YouTube player.")}
    />
  </View>;
}
const styles = StyleSheet.create({
  webView: { flex: 1, backgroundColor: "#000" },
  missing: { justifyContent: "center", padding: 20, backgroundColor: "#000" },
  text: { color: colors.onSurfaceVariant, textAlign: "center" },
});
