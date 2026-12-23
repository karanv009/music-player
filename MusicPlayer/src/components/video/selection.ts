import type { Track } from "@/data/home";
import type { VideoSelection } from "@/context/videoSessionState";
import { VideoId } from "./playerProtocol";

export function toVideoSelection(track: Track): VideoSelection | null {
  const id = VideoId.safeParse(track.providerId);
  return track.provider === "youtube" && id.success ? { id: id.data, title: track.title, artist: track.artist, artworkUrl: typeof track.artwork === "object" ? track.artwork.uri : undefined } : null;
}
