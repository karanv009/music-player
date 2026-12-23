import type { Track } from "@/data/home";
export const supportsDeviceAudio = false;
export async function requestDeviceAudioAccess(): Promise<boolean> { return false; }
export async function scanDeviceAudio(_onBatch?: (tracks: Track[]) => void, _shouldContinue?: () => boolean): Promise<Track[]> { return []; }
