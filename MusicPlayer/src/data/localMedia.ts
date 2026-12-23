import { z } from "zod";

export const MAX_DOWNLOADS = 250;
export const MAX_MEDIA_BYTES = 100 * 1024 * 1024;
export const MediaExtension = z.enum(["mp3", "m4a", "aac", "wav", "flac", "ogg", "opus", "mp4", "webm"]);
export const LocalFileId = z.string().regex(/^offline-[a-z0-9-]{8,80}\.(mp3|m4a|aac|wav|flac|ogg|opus|mp4|webm)$/);
export function mediaExtension(name: string) {
  return MediaExtension.safeParse(name.split(".").pop()?.toLowerCase());
}
// A MediaStore identifier is a reference, not an app-owned file.
export const DeviceAudioUri = z.string().regex(/^content:\/\/media\/[a-zA-Z0-9_-]+\/audio\/media\/\d+$/);
export function isDeviceAudio(id: string, providerId?: string) {
  return DeviceAudioUri.safeParse(providerId).success && id === "local:" + providerId;
}
export function isLocalTrackId(id: string, fileId?: string) {
  return (LocalFileId.safeParse(fileId).success && id === "local:" + fileId) || isDeviceAudio(id, fileId);
}
