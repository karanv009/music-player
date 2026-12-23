import type { Track } from "@/data/home";
export const supportsLocalMedia = false;
export type ImportResult = { tracks: Track[]; errors: string[]; canceled: boolean };
export async function pickLocalMedia(_remaining: number): Promise<ImportResult> {
  throw new Error("Offline imports are available in the installed phone app.");
}
export function resolveLocalMedia(_track: Track): string {
  throw new Error("Local phone files are not available in the web app.");
}
export async function deleteLocalMedia(_track: Track): Promise<void> {
  throw new Error("Local phone files are not available in the web app.");
}
