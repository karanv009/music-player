import { z } from "zod";
import { TrackSchema, type Track } from "@/data/home";
import { resolveLocalMedia } from "@/services/localMedia";

export const PROVIDER_LABELS = { youtube: "YouTube", audius: "Audius", jamendo: "Jamendo", local: "Local file" } as const;
const Provider = z.enum(["youtube", "audius", "jamendo"]);
const HttpUrl = z.string().url().refine((value) => /^https?:\/\//i.test(value));
const ApiTrack = z.object({
  id: z.string().min(1), provider: Provider, title: z.string().min(1),
  artist: z.string().min(1), duration: z.number().nonnegative().nullish(),
  thumbnail: HttpUrl.nullish(), source_url: HttpUrl.nullish(),
});
const SearchResponse = z.object({
  tracks: z.array(ApiTrack),
  providers: z.record(z.string(), z.string()),
});
const StreamResponse = z.object({ id: z.string(), provider: Provider, audio_url: HttpUrl });

const BASE_URL = (process.env.EXPO_PUBLIC_MUSIC_API_URL ||
  "https://music-player-backend-psi.vercel.app").replace(/\/$/, "");

async function request(path: string, signal?: AbortSignal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(cancel, 28000);
  try {
    const response = await fetch(BASE_URL + path, { signal: controller.signal });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(typeof body?.detail === "string" ? body.detail : `Music API returned ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}

export async function searchMusic(query: string, signal?: AbortSignal) {
  const data = SearchResponse.parse(await request(`/catalog/search?q=${encodeURIComponent(query)}&limit=5`, signal));
  const ranks = { youtube: 0, audius: 1, jamendo: 2 };
  const seen = new Set<string>();
  const tracks: Track[] = [];
  for (const item of data.tracks.sort((a, b) => ranks[a.provider] - ranks[b.provider])) {
    const id = `${item.provider}:${item.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const duration = item.duration == null ? "—" : `${Math.floor(item.duration / 60)}:${String(Math.floor(item.duration % 60)).padStart(2, "0")}`;
    tracks.push(TrackSchema.parse({
      ...item, id, providerId: item.id, provider: item.provider, duration,
      artwork: item.thumbnail ? { uri: item.thumbnail } : require("@/assets/images/stitch/artwork_2.jpg"),
    }));
  }
  return { tracks, providers: data.providers };
}

export async function resolveStream(track: Track, signal?: AbortSignal) {
  if (track.provider === "local") return resolveLocalMedia(track);
  if (!track.provider || !track.providerId) throw new Error("Demo track");
  const data = StreamResponse.parse(await request(
    `/catalog/stream/${track.provider}/${encodeURIComponent(track.providerId)}`, signal
  ));
  if (data.id !== track.providerId || data.provider !== track.provider) throw new Error("Wrong track");
  return data.audio_url;
}
