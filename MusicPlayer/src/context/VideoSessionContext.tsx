import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { AppState, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { VideoId } from "@/components/video/playerProtocol";

export type { VideoSelection } from "./videoSessionState";
import { initialSession, videoSessionReducer, type Session, type VideoSelection } from "./videoSessionState";
import type { PlayerEvent } from "@/components/video/playerProtocol";

type SessionContextValue = Session & {
  selectVideo: (video: VideoSelection, queue?: VideoSelection[]) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  stopVideo: () => void;
  retry: () => void;
  send: (action: "play" | "pause") => void;
  seek: (seconds: number) => void;
  reportEvent: (generation: number, event: PlayerEvent) => void;
  reportFailure: (generation: number, reason: string) => void;
  playerWidth: number;
  playerHeight: number;
  canShow: boolean;
};
const VideoSessionContext = createContext<SessionContextValue | null>(null);
// Audio only needs the stable stop command, not the video progress updates.
const StopVideoContext = createContext<() => void>(() => {});

export function VideoSessionProvider({ children }: { children: ReactNode }) {
  const [session, dispatch] = useReducer(videoSessionReducer, { ...initialSession, foreground: AppState.currentState !== "background" && AppState.currentState !== "inactive" });
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availableHeight = height - insets.top - insets.bottom;
  const playerWidth = Math.max(0, Math.min(width - 20, 720));
  const playerHeight = Math.min(Math.max(200, Math.round(playerWidth * 9 / 16)), Math.max(200, Math.floor(availableHeight * 0.33)));
  const canShow = playerWidth >= 200 && availableHeight >= 330;
  useEffect(() => {
    const update = (next: string | null | undefined) => dispatch({ type: "foreground", active: next !== "background" && next !== "inactive" && canShow });
    update(AppState.currentState);
    const listener = AppState.addEventListener("change", update);
    return () => listener.remove();
  }, [canShow]);

  const selectVideo = useCallback((video: VideoSelection, queue?: VideoSelection[]) => {
    if (VideoId.safeParse(video.id).success) dispatch({ type: "select", video, queue: queue?.filter((item) => VideoId.safeParse(item.id).success) });
  }, []);
  const toggleShuffle = useCallback(() => dispatch({ type: "shuffle" }), []);
  const cycleRepeat = useCallback(() => dispatch({ type: "repeat" }), []);
  const nextVideo = useCallback(() => dispatch({ type: "next" }), []);
  const previousVideo = useCallback(() => dispatch({ type: "previous" }), []);
  const stopVideo = useCallback(() => dispatch({ type: "stop" }), []);
  const retry = useCallback(() => dispatch({ type: "retry" }), []);
  const send = useCallback((action: "play" | "pause") => dispatch({ type: "control", action }), []);
  const seek = useCallback((seconds: number) => dispatch({ type: "seek", seconds }), []);
  const reportEvent = useCallback((generation: number, event: PlayerEvent) => dispatch({ type: "event", generation, event }), []);
  const reportFailure = useCallback((generation: number, reason: string) => dispatch({ type: "failure", generation, reason }), []);
  const value = useMemo(() => ({
    ...session, selectVideo, stopVideo, retry, send, seek, reportEvent, reportFailure, toggleShuffle, cycleRepeat, nextVideo, previousVideo,
    playerWidth, playerHeight, canShow,
  }), [session, selectVideo, stopVideo, retry, send, seek, reportEvent, reportFailure, toggleShuffle, cycleRepeat, nextVideo, previousVideo, playerWidth, playerHeight, canShow]);

  return <StopVideoContext.Provider value={stopVideo}>
    <VideoSessionContext.Provider value={value}>{children}</VideoSessionContext.Provider>
  </StopVideoContext.Provider>;
}
export function useVideoSession() {
  const value = useContext(VideoSessionContext);
  if (!value) throw new Error("VideoSessionProvider required");
  return value;
}
export function useStopVideo() { return useContext(StopVideoContext); }
