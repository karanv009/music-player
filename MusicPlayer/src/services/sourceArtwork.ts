import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";
import type { Track } from "@/data/home";
import { matchHint, type ArtworkHint } from "@/utils/sourceArtworkMatch";

const KEY = "vesper.source-artwork.v1";
const RemoteImage = z.string().url().refine((s) => /^https:\/\//i.test(s));
const Hint = z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{11}$/), title: z.string().min(1).max(500),
  duration: z.number().finite().nonnegative(), uri: RemoteImage });
const State = z.object({ hints: z.array(Hint).max(200), matched: z.array(z.object({ id: z.string().min(1).max(512), uri: RemoteImage })).max(500) });
type StateData = z.infer<typeof State>;
let cached: StateData | undefined;
let loading: Promise<StateData> | undefined;
let writes = Promise.resolve();
async function read(): Promise<StateData> {
  if (cached) return cached;
  if (!loading) loading = AsyncStorage.getItem(KEY).then((raw) => {
    try { return State.parse(raw ? JSON.parse(raw) : { hints: [], matched: [] }); }
    catch { return { hints: [], matched: [] }; }
  }).catch(() => ({ hints: [], matched: [] }));
  cached = await loading;
  return cached;
}
function update(change: (old: StateData) => StateData): Promise<void> {
  const work = writes.then(async () => {
    const next = change(await read());
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
    cached = next;
  });
  writes = work.catch(() => {});
  return work;
}
export async function rememberVideoArtwork(id: string, title: string, duration = 0, uri?: string) {
  const hint = Hint.safeParse({ id, title: title.trim().slice(0, 500), duration,
    uri: RemoteImage.safeParse(uri).success ? uri : "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg" });
  if (!hint.success) return;
  await update((s) => ({ ...s, hints: [hint.data, ...s.hints.filter((h) => h.id !== id)].slice(0, 200) }));
}
export async function sourceArtworkFor(track: Track): Promise<{ uri: string } | undefined> {
  if (track.provider !== "local") return undefined;
  const state = await read();
  const saved = state.matched.find((item) => item.id === track.id);
  const match = saved ?? matchHint(track, state.hints as ArtworkHint[]);
  return match ? { uri: match.uri } : undefined;
}
export async function saveMatchedArtwork(track: Track, artwork: { uri: string }) {
  if (track.provider !== "local") return;
  const uri = RemoteImage.parse(artwork.uri);
  await update((s) => ({ ...s, matched: [{ id: track.id, uri }, ...s.matched.filter((item) => item.id !== track.id)].slice(0, 500) }));
}
