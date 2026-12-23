import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { createPlayerPage, parsePlayerEvent, type VideoEmbedProps } from "./playerProtocol";

const subscribe = () => () => {};
const getOrigin = () => typeof window === "undefined" ? null : window.location.origin;
const getServerOrigin = () => null;

export default function TestVideoEmbed({ width, height, videoId, autoplay, command, onEvent, onFailure }: VideoEmbedProps) {
  const origin = useSyncExternalStore(subscribe, getOrigin, getServerOrigin);
  const iframe = useRef<HTMLIFrameElement>(null);
  const html = useMemo(() => origin ? createPlayerPage(videoId, origin, autoplay) : "", [videoId, origin, autoplay]);
  useEffect(() => {
    if (!origin) return;
    const listener = (message: MessageEvent) => {
      if (message.source !== iframe.current?.contentWindow || message.origin !== origin) return;
      const event = parsePlayerEvent(message.data);
      if (event) onEvent(event);
    };
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, [onEvent, origin]);
  useEffect(() => {
    if (origin && command) iframe.current?.contentWindow?.postMessage(command, origin);
  }, [command, origin]);
  if (!origin) return null;
  return <iframe
    ref={iframe}
    title="YouTube video"
    width={width}
    height={height}
    srcDoc={html}
    style={{ border: 0, display: "block", backgroundColor: "#000" }}
    allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
    allowFullScreen
    referrerPolicy="strict-origin-when-cross-origin"
    onError={() => onFailure("Could not load the YouTube player.")}
  />;
}
