import { match } from "ts-pattern";

import type { HatFrameSource } from "./_hat-frame-loader.util";
import type { HatPlayer } from "./_hat-player.util";

import { createHatPlayer } from "./_hat-player.util";
import { openHatWebGl } from "./_hat-strip-webgl.util";

export type HatPlayerCommand =
  | {
      canvas: OffscreenCanvas;
      clock: "page" | "worker";
      progress: number;
      side: number;
      sources: readonly HatFrameSource[];
      type: "start";
    }
  | { progress: number; type: "seek" }
  | { side: number; type: "resize" }
  | { now: number; type: "tick" };

export type HatPlayerReport =
  | { canPlay: boolean; type: "hello" }
  | { loadedShare: number; type: "progress" }
  | { isComplete: boolean; type: "ready" }
  | { type: "tick-wanted" };

const report = (message: HatPlayerReport) => {
  postMessage(message);
};

/** Safari 16 has a canvas in workers but no WebGL for it; the page then plays the hat itself. */
function canPlayHere() {
  if (typeof OffscreenCanvas === "undefined") return false;
  if (typeof requestAnimationFrame === "undefined") return false;

  const gl = new OffscreenCanvas(1, 1).getContext("webgl2");

  gl?.getExtension("WEBGL_lose_context")?.loseContext();

  return gl !== null;
}

let player: HatPlayer | null = null;
let pageStep: FrameRequestCallback | null = null;

const requestPageTick = (step: FrameRequestCallback) => {
  pageStep = step;
  report({ type: "tick-wanted" });
};

addEventListener("message", ({ data }: MessageEvent<HatPlayerCommand>) => {
  match(data)
    .with({ type: "start" }, ({ canvas, clock, progress, side, sources }) => {
      player = createHatPlayer({
        canvas,
        onProgress: (loadedShare) => {
          report({ loadedShare, type: "progress" });
        },
        onReady: (isComplete) => {
          report({ isComplete, type: "ready" });
        },
        openStrips: () => openHatWebGl(canvas),
        ...(clock === "page" && { requestTick: requestPageTick }),
        progress,
        side,
        sources,
      });
    })
    .with({ type: "seek" }, ({ progress }) => player?.seek(progress))
    .with({ type: "resize" }, ({ side }) => player?.resize(side))
    .with({ type: "tick" }, ({ now }) => pageStep?.(now))
    .exhaustive();
});

report({ canPlay: canPlayHere(), type: "hello" });
