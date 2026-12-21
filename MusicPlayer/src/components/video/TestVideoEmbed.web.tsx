import { createElement } from "react";
import type { TestVideoEmbedProps } from "./TestVideoEmbed";

// On web, use YouTube's standard visible embed rather than a native WebView.
// The browser iframe reports load status, not the YouTube playback state.
export default function TestVideoEmbed({
  width,
  height,
  videoId,
  onChangeState,
  onError,
}: TestVideoEmbedProps) {
  return createElement("iframe", {
    title: "YouTube video test",
    width,
    height,
    src: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`,
    style: { border: 0, display: "block" },
    allow: "encrypted-media; fullscreen; picture-in-picture",
    allowFullScreen: true,
    referrerPolicy: "strict-origin-when-cross-origin",
    onLoad: () => onChangeState("Embed loaded — tap play"),
    onError: () => onError("The embedded player could not be loaded."),
  });
}
