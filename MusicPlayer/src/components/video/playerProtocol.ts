import { z } from "zod";

export const VideoId = z.string().regex(/^[A-Za-z0-9_-]{11}$/);
const Seconds = z.number().finite().nonnegative();
export const PlayerEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready") }),
  z.object({ type: z.literal("status"), state: z.number().int(), elapsed: Seconds, duration: Seconds }),
  z.object({ type: z.literal("error"), code: z.number().int() }),
  z.object({ type: z.literal("blocked") }),
]);
export type PlayerEvent = z.infer<typeof PlayerEventSchema>;
export type PlayerCommand =
  | { serial: number; action: "play" | "pause" | "restart" }
  | { serial: number; action: "seek"; seconds: number };

export interface VideoEmbedProps {
  width: number;
  height: number;
  videoId: string;
  autoplay?: boolean;
  command: PlayerCommand | null;
  onEvent: (event: PlayerEvent) => void;
  onFailure: (reason: string) => void;
}

export function parsePlayerEvent(raw: unknown): PlayerEvent | null {
  try {
    const value = typeof raw === "string" ? JSON.parse(raw) : raw;
    const result = PlayerEventSchema.safeParse(value);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function videoError(code: number) {
  switch (code) {
    case 2: return "Invalid video ID.";
    case 5: return "YouTube could not play this video in the embedded player.";
    case 100: return "This video is private, removed or unavailable.";
    case 101:
    case 150: return "The video owner does not allow embedding. Open it on YouTube.";
    case 153: return "YouTube could not verify the embedded player's app identity.";
    default: return "YouTube playback failed (" + code + ").";
  }
}

// The only media player in this page is the official, visible YouTube iframe.
// IDs and the origin are validated before being placed into the HTML.
export function createPlayerPage(videoId: string, origin: string, autoplay = false) {
  const id = VideoId.parse(videoId);
  if (!/^https?:\/\/(?:[a-z0-9._-]+|\[[a-f0-9:]+\])(?::[0-9]+)?$/i.test(origin)) {
    throw new Error("Invalid player origin");
  }
  const config = JSON.stringify({ videoId: id, origin, autoplay }).replace(/</g, "\\u003c");
  return `<!doctype html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="strict-origin-when-cross-origin">
<style>html,body,#player{width:100%;height:100%;margin:0;background:#000;overflow:hidden}iframe{display:block;border:0}</style>
</head><body><div id="player"></div><script>
(function () {
  "use strict";
  var config = ${config};
  var player, ready = false;
  function send(message) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message));
    else window.parent.postMessage(message, config.origin);
  }
  function number(value) {
    return typeof value === "number" && isFinite(value) && value >= 0 ? value : 0;
  }
  function snapshot() {
    if (!ready || !player) return;
    try {
      send({type:"status",state:player.getPlayerState(),elapsed:number(player.getCurrentTime()),duration:number(player.getDuration())});
    } catch (_) {}
  }
  function command(value) {
    if (!ready || !player || !value) return;
    if (value.action === "play") player.playVideo();
    else if (value.action === "pause") player.pauseVideo();
    else if (value.action === "restart") { player.seekTo(0, true); player.playVideo(); }
    else if (value.action === "seek" && typeof value.seconds === "number" && isFinite(value.seconds)) {
      var duration = number(player.getDuration());
      if (duration > 0) player.seekTo(Math.max(0, Math.min(value.seconds, duration)), true);
    }
    snapshot();
  }
  window.vesperVideoCommand = command;
  window.addEventListener("message", function (event) {
    if (event.source === window.parent && event.origin === config.origin) command(event.data);
  });
  window.onYouTubeIframeAPIReady = function () {
    player = new YT.Player("player", {
      width:"100%", height:"100%", videoId:config.videoId,
      playerVars:{autoplay:config.autoplay ? 1 : 0, controls:1, playsinline:1, origin:config.origin},
      events:{
        onReady:function () { ready = true; send({type:"ready"}); snapshot(); },
        onStateChange:snapshot,
        onError:function (event) { send({type:"error",code:event.data}); },
        onAutoplayBlocked:function () { send({type:"blocked"}); }
      }
    });
  };
  var timer = setInterval(snapshot, 500);
  window.addEventListener("pagehide", function () {
    clearInterval(timer);
    if (player && player.destroy) player.destroy();
  });
  var script = document.createElement("script");
  script.src = "https://www.youtube.com/iframe_api";
  script.onerror = function () { send({type:"error",code:5}); };
  document.head.appendChild(script);
})();
</script></body></html>`;
}
