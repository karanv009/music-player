import type { Track } from "@/data/home";

export type ArtworkHint = { id: string; title: string; duration: number; uri: string };
export function normalTitle(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
export function secondsOf(value: string) {
  const parts = value.split(":").map(Number);
  if (parts.length !== 2 && parts.length !== 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  return parts.reduce((total, n) => total * 60 + n, 0);
}
function compatibleDuration(a: number, b: number) {
  return !a || !b || Math.abs(a - b) <= 5;
}
// Only previously selected sources, exact normalized titles or explicit ID;
// never choose a fuzzy match or automatically search a user's phone filenames.
export function matchHint(track: Track, hints: ArtworkHint[]): ArtworkHint | undefined {
  const id = /\[([A-Za-z0-9_-]{11})\]$/.exec(track.title)?.[1];
  const fromTitle = normalTitle(track.title);
  const duration = secondsOf(track.duration);
  const candidates = hints.filter((h) => (id ? h.id === id : fromTitle.length >= 5 && normalTitle(h.title) === fromTitle) &&
    compatibleDuration(duration, h.duration));
  const unique = [...new Map(candidates.map((h) => [h.id, h])).values()];
  return unique.length === 1 ? unique[0] : undefined;
}
// For a new on-demand backend search, require exact title and known duration,
// and refuse to choose between distinct results.
export function matchSearchArtwork(local: Track, candidates: Track[]) {
  const title = normalTitle(local.title);
  const duration = secondsOf(local.duration);
  if (title.length < 5 || !duration) return undefined;
  const matches = candidates.filter((t) =>
    normalTitle(t.title) === title && secondsOf(t.duration) > 0 &&
    compatibleDuration(duration, secondsOf(t.duration)) &&
    typeof t.artwork === "object" && /^https:\/\//i.test(t.artwork.uri));
  const distinct = [...new Map(matches.map((t) => [t.id, t])).values()];
  return distinct.length === 1 && typeof distinct[0].artwork === "object" ? distinct[0].artwork : undefined;
}
