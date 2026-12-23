import { Platform } from "react-native";
import { AssetField, MediaType, Query, getPermissionsAsync, requestPermissionsAsync } from "expo-media-library";
import { TrackSchema, type Track } from "@/data/home";
import { sourceArtworkFor } from "@/services/sourceArtwork";
import { localArtwork } from "@/services/localArtwork";
import { DeviceAudioUri, mediaExtension } from "@/data/localMedia";

export const supportsDeviceAudio = Platform.OS === "android";
const MAX_DEVICE_TRACKS = 500;

export async function requestDeviceAudioAccess() {
  if (!supportsDeviceAudio) return false;
  return (await requestPermissionsAsync(false, ["audio"])).granted;
}

function formatDuration(milliseconds: number | null) {
  if (milliseconds === null || !Number.isFinite(milliseconds) || milliseconds <= 0) return "—";
  const total = Math.floor(milliseconds / 1000);
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
}

const covers = new Map<string, { version: number; expires: number; uri?: string }>();
export async function scanDeviceAudio(onBatch?: (tracks: Track[]) => void, shouldContinue: () => boolean = () => true): Promise<Track[]> {
  if (!supportsDeviceAudio) return [];
  if (!(await getPermissionsAsync(false, ["audio"])).granted) {
    throw new Error("Allow Music and audio access in Android Settings.");
  }
  // SDK 58's bulk metadata query returns Android MediaStore content URIs.
  // No audio file is copied, uploaded, or read into JavaScript memory.
  const assets = await new Query()
    .eq(AssetField.MEDIA_TYPE, MediaType.AUDIO)
    .orderBy({ key: AssetField.MODIFICATION_TIME, ascending: false })
    .limit(MAX_DEVICE_TRACKS)
    .exeForMetadata();
  const tracks = new Map<string, Track>();
  const jobs: { track: Track; version: number }[] = [];
  for (const asset of assets) {
    if (!asset.filename || asset.mediaType !== MediaType.AUDIO || !mediaExtension(asset.filename).success) continue;
    const uri = DeviceAudioUri.safeParse(asset.id);
    if (!uri.success) continue;
    const title = asset.filename.replace(/\.[^.]+$/, "").trim().slice(0, 200) || "Device audio";
    const track = TrackSchema.parse({
      id: "local:" + uri.data, provider: "local", providerId: uri.data, title,
      artist: "On this device", duration: formatDuration(asset.duration),
      artwork: require("@/assets/images/stitch/artwork_2.jpg"),
    });
    if (tracks.has(track.id)) continue;
    tracks.set(track.id, track);
    const version = asset.modificationTime ?? 0;
    const cached = covers.get(track.id);
    if (cached && cached.version === version && cached.expires > Date.now()) {
      if (cached.uri) tracks.set(track.id, { ...track, artwork: { uri: cached.uri } });
      else {
        const matched = await sourceArtworkFor(track);
        if (matched) tracks.set(track.id, { ...track, artwork: matched });
      }
    } else jobs.push({ track, version });
  }
  if (!shouldContinue()) return [];
  for (const id of covers.keys()) if (!tracks.has(id)) covers.delete(id);
  if (jobs.length) onBatch?.([...tracks.values()]);
  let lastPublish = Date.now();
  for (let i = 0; i < jobs.length; i++) {
    // Give presses and navigation a chance to run between native file reads.
    if (i % 2 === 0) await new Promise<void>(resolve => setTimeout(resolve, 12));
    if (!shouldContinue()) break;
    const {track, version} = jobs[i];
    const embedded = await localArtwork(track.providerId!, version);
    if (!shouldContinue()) break;
    covers.set(track.id, { version, expires: Date.now() + (embedded ? 1800000 : 300000), uri: embedded?.uri });
    const artwork = embedded ?? await sourceArtworkFor(track);
    if (artwork) tracks.set(track.id, { ...track, artwork });
    if (artwork && Date.now() - lastPublish > 650 && shouldContinue()) {
      onBatch?.([...tracks.values()]);
      lastPublish = Date.now();
    }
  }
  const result = [...tracks.values()];
  return result;
}
