import { requireOptionalNativeModule } from "expo-modules-core";
import { Alert, AppState, Linking } from "react-native";

export async function sendToSnaptube(id: string): Promise<boolean> {
  const bridge = requireOptionalNativeModule<{send(id: string): Promise<string>}>("MusicHandoff");
  if (!bridge) {
    Alert.alert("Update MusicPlayer", "Install the new Android build to enable direct sharing.");
    return false;
  }
  let left = false;
  let resume!: () => void;
  const returned = new Promise<void>(resolve => { resume = resolve; });
  const sub = AppState.addEventListener("change", state => {
    if (state === "background") left = true;
    if (state === "active" && left) resume();
  });
  try {
    const result = await bridge.send(id);
    if (result === "missing") {
      Alert.alert("Snaptube unavailable", "The supported Android version of Snaptube wasn't found.", [
        { text: "Cancel", style: "cancel" },
        { text: "Download Snaptube", onPress: () => {
          void Linking.openURL("https://www.snaptube.com/").catch(() => Alert.alert("Could not open the website"));
        }}
      ]);
      return false;
    }
    if (result !== "opened") {
      Alert.alert("Unable to share", "Snaptube could not receive this link.");
      return false;
    }
    // A floating activity may leave MusicPlayer active. In that case prepare Downloads behind it.
    if (left || AppState.currentState === "background") {
      left = true;
      await returned;
    }
    return true;
  } catch {
    Alert.alert("Unable to open Snaptube", "Try again from the player.");
    return false;
  } finally { sub.remove(); }
}
