import { assetUrl } from "@/shared/lib";
import { logBrowserFailure } from "@/shared/lib/client";

import { openHatPlayer } from "./_hat-player-host.util";
import { hatCanvasSide, hatStageProgress, observeHatStage } from "./_hat-stage-observers.util";
import { hatFrameCount, hatFrameTime, hatTimelineEnd } from "./_hat-timeline.util";

type HatScrollSequenceOptions = {
  isStill: boolean;
  onProgress: (loadedShare: number) => void;
  onReady: () => void;
};

const allFrames = Array.from({ length: hatFrameCount }, (_, index) => index);
/** Half open: the one frame for visitors who asked for less motion. */
const stillFrame = 53;

// Absolute, because a worker resolves a relative URL against its own script.
const hatFrameUrl = (index: number) =>
  new URL(
    assetUrl(`/kolahatbox/quality-frames/frame-${String(index).padStart(3, "0")}.webp`),
    window.location.href,
  ).href;

/** Puts the hat on the stage and turns it with the scroll; returns the disposer. */
export function playHatScrollSequence(
  stage: HTMLElement,
  { isStill, onProgress, onReady }: HatScrollSequenceOptions,
) {
  // Made here, not in JSX: a canvas is handed to a worker once, and an effect can run twice.
  const canvas = document.createElement("canvas");

  canvas.className = "size-full";
  stage.append(canvas);

  // The still hat keeps to its own point; the scroll then only asks for it again if it was lost.
  const pointOfTurn = (scrolled: number) =>
    isStill ? hatFrameTime(stillFrame) / hatTimelineEnd : scrolled;

  const player = openHatPlayer({
    canvas,
    onProgress,
    onReady: (isComplete) => {
      // Once per load, here and not in the worker, which has no logger of its own.
      if (!isComplete) {
        logBrowserFailure(
          "warn",
          { component: "hat-player", event: "landing.hat-frames.missed" },
          null,
          "Some hat frames did not load",
        );
      }
      onReady();
    },
    progress: pointOfTurn(hatStageProgress(stage)),
    side: hatCanvasSide(stage.getBoundingClientRect().width),
    sources: (isStill ? [stillFrame] : allFrames).map((index) => ({
      index,
      url: hatFrameUrl(index),
    })),
  });

  const stopObserving = observeHatStage(stage, {
    onProgress: (progress) => {
      player.seek(pointOfTurn(progress));
    },
    onSide: player.resize,
  });

  return () => {
    stopObserving();
    player.dispose();
    canvas.remove();
  };
}
