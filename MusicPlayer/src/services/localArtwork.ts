import { Directory, File, FileMode, Paths } from "expo-file-system";
import { findEmbeddedArtwork, type Cover } from "@/utils/embeddedArtwork";

type Artwork = { uri: string };
const inFlight = new Map<string, Promise<Artwork | undefined>>();
const missing = new Map<string, number>();
const extensions = ["jpg", "png", "webp"] as const;
const MAX_READ_FALLBACK = 12 * 1024 * 1024;
const MISS_TTL = 5 * 60 * 1000;
// Work on the existing media URI; copy only the small extracted cover image.
async function readCover(file: File): Promise<Cover | null> {
  try {
    const handle = file.open(FileMode.ReadOnly);
    try {
      const size = handle.size;
      if (!size || size < 12) throw new Error("Audio file size unavailable");
      return await findEmbeddedArtwork(async (position, length) => {
        handle.offset = position;
        return handle.readBytes(length);
      }, size);
    } finally { handle.close(); }
  } catch (error) {
    // Some Android content providers do not allow seeking. A bounded read is
    // safe for small files, but never load arbitrarily large audio into memory.
    if (!file.size || file.size > MAX_READ_FALLBACK) throw error;
    const bytes = await file.bytes();
    if (bytes.length > MAX_READ_FALLBACK) throw error;
    return findEmbeddedArtwork(async (position, length) => bytes.slice(position, position + length), bytes.length);
  }
}
async function extract(uri: string, key: string): Promise<Artwork | undefined> {
  // New cache version avoids old permanent ".none" markers.
  const folder = new Directory(Paths.document, "offline-artwork-v2");
  folder.create({ intermediates: true, idempotent: true });
  for (const ext of extensions) {
    const cached = new File(folder, key + "." + ext);
    if (cached.exists && cached.size > 0) return { uri: cached.uri };
  }
  if ((missing.get(key) ?? 0) > Date.now()) return undefined;
  const cover = await readCover(new File(uri));
  if (!cover) {
    if (missing.size >= 1000) missing.clear();
    missing.set(key, Date.now() + MISS_TTL);
    return undefined;
  }
  const dest = new File(folder, key + "." + cover.extension);
  try {
    await dest.write(cover.bytes);
    if (dest.size !== cover.bytes.length) throw new Error("Artwork was not saved completely.");
    return { uri: dest.uri };
  } catch {
    try { if (dest.exists) dest.delete(); } catch { /* best effort */ }
    return undefined;
  }
}
export function localArtwork(uri: string, version: number | string = 0): Promise<Artwork | undefined> {
  let modified = 0, size = 0;
  try { const file = new File(uri); modified = file.modificationTime ?? 0; size = file.size ?? 0; }
  catch { /* provider metadata may be inaccessible; try opening below */ }
  const source = uri.startsWith("content://media/") ? uri : uri.split("/").pop() ?? "";
  const key = (source + "_" + version + "_" + modified + "_" + size).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180);
  const pending = inFlight.get(key);
  if (pending) return pending;
  const work = extract(uri, key).catch(() => undefined).finally(() => inFlight.delete(key));
  inFlight.set(key, work);
  return work;
}
