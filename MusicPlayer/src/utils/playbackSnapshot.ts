export type PlaybackSnapshot = {
  playing: boolean;
  currentTime: number;
  duration: number;
  finished: boolean;
  error: string | null;
  loaded: boolean;
  buffering: boolean;
};

export function samePlaybackSnapshot(a: PlaybackSnapshot, b: PlaybackSnapshot): boolean {
  return a.playing === b.playing &&
    a.currentTime === b.currentTime &&
    a.duration === b.duration &&
    a.finished === b.finished &&
    a.error === b.error &&
    a.loaded === b.loaded &&
    a.buffering === b.buffering;
}
