import { sendToSnaptube } from "./musicHandoff";
import { Alert, Platform, Share } from "react-native";
import { z } from "zod";
import { rememberVideoArtwork } from "@/services/sourceArtwork";

const YouTubeId = z.string().regex(/^[A-Za-z0-9_-]{11}$/);
export async function shareVideoLink(id: unknown, source?: { directSnaptube?: boolean; title: string; duration?: number; artworkUrl?: string }) {
  const parsed = YouTubeId.safeParse(id);
  if (!parsed.success) {
    Alert.alert("Invalid video", "The video link is unavailable.");
    return false;
  }
  const url = "https://www.youtube.com/watch?v=" + parsed.data;
  if (source) await rememberVideoArtwork(parsed.data, source.title, source.duration, source.artworkUrl).catch(() => {});
  try {
    if (Platform.OS === "web") {
      if (typeof navigator !== "undefined" && navigator.share) await navigator.share({ url });
      else if (typeof navigator !== "undefined" && navigator.clipboard) await navigator.clipboard.writeText(url);
      else throw new Error("Link sharing is not available in this browser.");
    } else {
      // This is a user-initiated system share action, not a download command.
      if (Platform.OS === "android" && source?.directSnaptube) return await sendToSnaptube(parsed.data);
      const result = await Share.share({ message: url });
      // Android reports sharedAction even for chooser dismissals; this is not
      // a download completion signal. iOS can report an explicit dismissal.
      if (result.action === Share.dismissedAction) return false;
    }
    return true;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return false;
    Alert.alert("Could not share", error instanceof Error ? error.message : "Try again.");
    return false;
  }
}
