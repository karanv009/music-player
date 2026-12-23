import * as DocumentPicker from "expo-document-picker";
import { sourceArtworkFor } from "@/services/sourceArtwork";
import { localArtwork } from "@/services/localArtwork";
import { Directory, File, Paths } from "expo-file-system";
import { TrackSchema, type Track } from "@/data/home";
import { LocalFileId, MAX_MEDIA_BYTES, mediaExtension, isDeviceAudio, DeviceAudioUri } from "@/data/localMedia";

export const supportsLocalMedia = true;
export type ImportResult = { tracks: Track[]; errors: string[]; canceled: boolean };

function directory() { return new Directory(Paths.document, "offline-media"); }

function importedFile(track: Track) {
  if (track.provider !== "local" || track.id !== "local:" + track.providerId || !LocalFileId.safeParse(track.providerId).success) {
    throw new Error("Invalid local media identifier.");
  }
  return new File(directory(), LocalFileId.parse(track.providerId));
}

export function resolveLocalMedia(track: Track): string {
  // Android's audio player opens MediaStore content URIs directly.
  if (track.provider === "local" && isDeviceAudio(track.id, track.providerId)) {
    return DeviceAudioUri.parse(track.providerId);
  }
  const file = importedFile(track);
  if (!file.exists || !file.size) throw new Error("This local file is missing. Import it again.");
  return file.uri;
}

// Only the app's own copy is ever deleted, not the original selected by the user.
export async function deleteLocalMedia(track: Track) {
  if (track.provider === "local" && isDeviceAudio(track.id, track.providerId)) return;
  const file = importedFile(track);
  if (file.exists) await file.delete();
}

export async function pickLocalMedia(remaining: number): Promise<ImportResult> {
  const result: ImportResult = { tracks: [], errors: [], canceled: false };
  if (remaining <= 0) throw new Error("Your Downloads library is full.");
  const picked = await DocumentPicker.getDocumentAsync({
    type: ["audio/*", "video/mp4", "video/webm"], multiple: true, copyToCacheDirectory: true,
  });
  if (picked.canceled) return { ...result, canceled: true };
  const folder = directory();
  folder.create({ idempotent: true, intermediates: true });
  for (const asset of picked.assets) {
    let destination: File | undefined;
    try {
      if (result.tracks.length >= remaining) throw new Error("Downloads library is full.");
      const extension = mediaExtension(asset.name);
      if (!extension.success) throw new Error("Unsupported media format.");
      if (asset.mimeType && !/^(audio\/|video\/(mp4|webm)$|application\/octet-stream$)/i.test(asset.mimeType)) throw new Error("Not a supported audio or video file.");
      const source = new File(asset.uri);
      const bytes = source.size;
      if (!source.exists || !bytes || bytes > MAX_MEDIA_BYTES) throw new Error("File is empty, inaccessible or larger than 100 MB.");
      let name: string;
      do {
        name = "offline-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12) + "." + extension.data;
        destination = new File(folder, name);
      } while (destination.exists);
      await source.copy(destination);
      if (!destination.exists || destination.size !== bytes) throw new Error("The file copy did not finish.");
      const title = asset.name.replace(/\.[^.]+$/, "").trim().slice(0, 200) || "Imported media";
      const track = TrackSchema.parse({
        id: "local:" + name, provider: "local", providerId: name, title,
        artist: "Local file", duration: "—", artwork: require("@/assets/images/stitch/artwork_2.jpg"),
      });
      const artwork = await localArtwork(destination.uri) ?? await sourceArtworkFor(track);
      result.tracks.push(artwork ? { ...track, artwork } : track);
    } catch (error) {
      try { if (destination?.exists) await destination.delete(); } catch { /* best-effort cleanup */ }
      result.errors.push(asset.name.slice(0, 100) + ": " + (error instanceof Error ? error.message : "Import failed."));
    } finally {
      // DocumentPicker creates a temporary cache copy; never delete the real source.
      try {
        if (asset.uri.startsWith(Paths.cache.uri.replace(/\/?$/, "/"))) {
          const temporary = new File(asset.uri);
          if (temporary.exists) await temporary.delete();
        }
      } catch { /* cache can be cleaned by the OS */ }
    }
  }
  return result;
}
