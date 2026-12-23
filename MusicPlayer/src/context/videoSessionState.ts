import { videoError, type PlayerCommand, type PlayerEvent } from "@/components/video/playerProtocol";
import { nextItem, nextRepeat, orderedQueue, previousItem, shuffleIds, uniqueQueue, type RepeatMode } from "@/utils/playbackOrder";

export type VideoSelection = { id: string; title: string; artist: string; artworkUrl?: string };
export type Session = {
  video: VideoSelection | null;
  queue: VideoSelection[];
  shuffle: boolean;
  shuffleOrder: string[];
  repeat: RepeatMode;
  generation: number;
  autoplay: boolean;
  ready: boolean;
  state: number;
  elapsed: number;
  duration: number;
  endedHandled: boolean;
  error: string;
  hint: string;
  command: PlayerCommand | null;
  foreground: boolean;
};

export const initialSession: Session = {
  video: null, queue: [], shuffle: false, shuffleOrder: [], repeat: "off",
  generation: 0, autoplay: false, ready: false, state: -1, elapsed: 0, duration: 0, endedHandled: false,
  error: "", hint: "", command: null, foreground: true,
};
export type Action =
  | { type: "select"; video: VideoSelection; queue?: VideoSelection[] }
  | { type: "stop" | "retry" | "next" | "previous" | "shuffle" | "repeat" }
  | { type: "foreground"; active: boolean }
  | { type: "event"; generation: number; event: PlayerEvent }
  | { type: "failure"; generation: number; reason: string }
  | { type: "control"; action: "play" | "pause" }
  | { type: "seek"; seconds: number };

function reset(session: Session, video: VideoSelection | null, autoplay: boolean): Session {
  return { ...initialSession, video, queue: session.queue, shuffle: session.shuffle,
    repeat: session.repeat, shuffleOrder: session.shuffleOrder,
    generation: session.generation + 1, foreground: session.foreground, autoplay: autoplay && session.foreground };
}
function issue(session: Session, action: "play" | "pause" | "restart"): Session {
  return { ...session, command: { serial: (session.command?.serial ?? 0) + 1, action } };
}
function goTo(session: Session, video: VideoSelection) {
  if (session.video?.id !== video.id || !session.ready || session.error) return reset(session, video, true);
  return issue({ ...session, endedHandled: true, hint: "" }, "restart");
}
function advance(session: Session, ended: boolean) {
  if (!session.video) return session;
  const next = nextItem(orderedQueue(session.queue, session.shuffleOrder, session.shuffle), session.video.id, session.repeat, ended);
  return next ? goTo(session, next) : session;
}

export function videoSessionReducer(session: Session, action: Action): Session {
  switch (action.type) {
    case "select": {
      const candidates = action.queue ?? (session.video?.id === action.video.id ? session.queue : [action.video]);
      const queue = uniqueQueue(candidates.some((item) => item.id === action.video.id) ? candidates : [action.video, ...candidates]);
      const updated = { ...session, queue, shuffleOrder: session.shuffle ? shuffleIds(queue, action.video.id) : [] };
      if (session.video?.id === action.video.id && session.ready && !session.error) {
        return session.state === 0 ? goTo(updated, action.video) : issue({ ...updated, hint: "" }, "play");
      }
      return reset(updated, action.video, true);
    }
    case "stop": return session.video ? reset({ ...session, queue: [], shuffleOrder: [] }, null, false) : session;
    case "retry": return session.video ? reset(session, session.video, true) : session;
    case "shuffle": return { ...session, shuffle: !session.shuffle,
      shuffleOrder: !session.shuffle && session.video ? shuffleIds(session.queue, session.video.id) : [] };
    case "repeat": return { ...session, repeat: nextRepeat(session.repeat) };
    case "next": return session.foreground ? advance(session, false) : session;
    case "previous": {
      if (!session.foreground || !session.video) return session;
      if (session.elapsed > 3 && session.ready && !session.error) {
        return { ...session, command: { serial: (session.command?.serial ?? 0) + 1, action: "seek", seconds: 0 } };
      }
      const previous = previousItem(orderedQueue(session.queue, session.shuffleOrder, session.shuffle), session.video.id, session.repeat);
      if (previous) return goTo(session, previous);
      return session.ready && !session.error ? { ...session, command: { serial: (session.command?.serial ?? 0) + 1, action: "seek", seconds: 0 } } : session;
    }
    case "foreground":
      if (session.foreground === action.active) return session;
      // Remount paused; never request autoplay when returning from the background.
      return { ...reset(session, session.video, false), foreground: action.active };
    case "event": {
      if (!session.foreground || !session.video || action.generation !== session.generation) return session;
      const event = action.event;
      if (event.type === "ready") {
        return session.ready && !session.error && !session.hint
          ? session : { ...session, ready: true, error: "", hint: "" };
      }
      if (event.type === "status") {
        const updated = { ...session, state: event.state, elapsed: event.elapsed, duration: event.duration,
          hint: event.state === 1 ? "" : session.hint,
          endedHandled: event.state === 1 ? false : session.endedHandled };
        if (event.state === 0 && !session.endedHandled) return advance({ ...updated, endedHandled: true }, true);
        // YouTube sends both state changes and periodic snapshots. Ignore
        // duplicate snapshots while still processing genuine progress and end events.
        if (updated.state === session.state && updated.elapsed === session.elapsed &&
            updated.duration === session.duration && updated.hint === session.hint &&
            updated.endedHandled === session.endedHandled) return session;
        return updated;
      }
      if (event.type === "error") {
        const error = videoError(event.code);
        return session.error === error ? session : { ...session, error };
      }
      const hint = "Tap Play inside the YouTube video to begin.";
      return session.hint === hint ? session : { ...session, hint };
    }
    case "failure":
      return session.video && action.generation === session.generation && session.error !== action.reason
        ? { ...session, error: action.reason } : session;
    case "control":
      if (!session.ready || session.error || !session.foreground) return session;
      return session.state === 0 && action.action === "play" ? issue(session, "restart") : issue(session, action.action);
    case "seek":
      if (!session.ready || session.error || !session.foreground || session.duration <= 0 || !Number.isFinite(action.seconds)) return session;
      return { ...session, command: { serial: (session.command?.serial ?? 0) + 1, action: "seek", seconds: Math.max(0, Math.min(action.seconds, session.duration)) } };
  }
}
