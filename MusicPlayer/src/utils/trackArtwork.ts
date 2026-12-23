import type { Track } from "@/data/home";

export function sameArtwork(a: Track["artwork"], b: Track["artwork"]) {
  return typeof a === "number" || typeof b === "number" ? a === b : a.uri === b.uri;
}
export function refreshArtwork<T extends Track>(track: T, latest: ReadonlyMap<string, Track>): T {
  const replacement = latest.get(track.id);
  if (track.provider !== "local" || !replacement || typeof replacement.artwork === "number" || sameArtwork(track.artwork, replacement.artwork)) return track;
  return { ...track, artwork: replacement.artwork };
}
export function refreshTrackList<T extends Track>(tracks: T[], latest: ReadonlyMap<string, Track>): T[] {
  let changed = false;
  const next = tracks.map((track) => {
    const updated = refreshArtwork(track, latest);
    if (updated !== track) changed = true;
    return updated;
  });
  return changed ? next : tracks;
}
