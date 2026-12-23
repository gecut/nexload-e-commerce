import type { HatFrameSource } from "./_hat-frame-loader.util";
import type { HatCanvas, HatStrip, HatStripFactory } from "./_hat-strip.types";

import { createHatFrameLoader, decodeHatFrame, hatRetryPauseMs } from "./_hat-frame-loader.util";
import { createHatMotion } from "./_hat-motion.util";
import { createHatQueue } from "./_hat-queue.util";
import {
  hatFrameMix,
  hatFrameTime,
  hatTimelineEnd,
  nearestHatFrameTime,
} from "./_hat-timeline.util";

export type HatPlayerOptions = {
  canvas: HatCanvas;
  onProgress: (loadedShare: number) => void;
  /** `isComplete` is false when some frames could not be had. */
  onReady: (isComplete: boolean) => void;
  /** Called again after a lost graphics context: nothing made before it survives. */
  openStrips: () => HatStripFactory | null;
  /** The point of the turn to open at, 0 to 1. */
  progress: number;
  /** Runs the step once, at the next refresh of the display. */
  requestTick?: (step: FrameRequestCallback) => void;
  side: number;
  sources: readonly HatFrameSource[];
};

export type HatPlayer = {
  dispose: () => void;
  resize: (side: number) => void;
  /** Aims at a point of the turn, 0 to 1; the hat glides there. */
  seek: (progress: number) => void;
};

type StoredFrames = {
  build: number;
  /** In ascending order. */
  indexes: number[];
  strip: HatStrip;
};

/** Enough to keep the decoder busy without holding many full-size bitmaps at once. */
const maxParallelDecodes = 4;
/** A dragged window passes many sizes; the frames are stored again once it stays at one. */
const resizePauseMs = 200;
/** Frames that could not be downloaded are asked for again by a scroll, this many times. */
const maxRetries = 12;

/**
 * Decodes every frame once and keeps it ready. After that a scroll costs one draw call and no
 * decode, so the hat cannot fall behind the finger.
 */
export function createHatPlayer({
  canvas,
  onProgress,
  onReady,
  openStrips,
  progress,
  requestTick = (step) => requestAnimationFrame(step),
  side: initialSide,
  sources,
}: HatPlayerOptions): HatPlayer {
  const controller = new AbortController();
  const { signal } = controller;
  const loadFrame = createHatFrameLoader(signal);

  let strips = openStrips();
  let side = initialSide;
  /** What the canvas shows. */
  let shown: StoredFrames | null = null;
  let buildCount = 0;
  /** The size the latest build stores the frames at. */
  let storedSide = 0;
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;
  let isReady = false;
  let loadedShare = 0;
  let missing: number[] = [];
  let retryAt = 0;
  let retryCount = 0;

  const motion = createHatMotion({
    draw: (time) => {
      const picture = shown && hatFrameMix(shown.indexes, time);

      if (picture) shown?.strip.draw(picture);
    },
    requestTick,
    restAt: (time) => nearestHatFrameTime(shown?.indexes ?? [], time),
    target: progress * hatTimelineEnd,
  });

  // The frames around the visitor come first, then the turn fills outwards.
  const distance = (index: number) => Math.abs(hatFrameTime(index) - motion.target());
  const byDistance = (a: number, b: number) => distance(a) - distance(b);

  const decodeInTurn = createHatQueue(maxParallelDecodes);
  const downloads = new Map(
    [...sources]
      .sort((a, b) => byDistance(a.index, b.index))
      .map(({ index, url }) => [index, loadFrame(url)]),
  );

  const isStale = ({ build }: StoredFrames) => signal.aborted || build !== buildCount;

  /** Decodes and stores one frame, unless the frames it belongs to are no longer wanted. */
  async function storeFrame(frames: StoredFrames, index: number, blob: Blob) {
    const bitmap = isStale(frames) ? null : await decodeHatFrame(blob);

    if (bitmap && !isStale(frames) && frames.strip.store(index, bitmap)) {
      frames.indexes.push(index);
      frames.indexes.sort((a, b) => a - b);
    }
    bitmap?.close();
  }

  /** Stores these frames as their downloads arrive, and notes the ones the connection lost. */
  async function store(frames: StoredFrames, indexes: number[], onDone?: () => void) {
    const lost: number[] = [];

    await Promise.all(
      indexes.map(async (index) => {
        const download = await downloads.get(index);

        if (download instanceof Blob) {
          await decodeInTurn(() => storeFrame(frames, index, download));
        }
        if (isStale(frames)) return;

        if (download === "lost") lost.push(index);
        onDone?.();
        if (shown === frames) motion.play();
      }),
    );
    if (isStale(frames)) return;

    missing = lost;
    retryAt = Date.now() + hatRetryPauseMs(retryCount);
  }

  /** Stores every frame at the present size. Frames already on screen stay until the end. */
  async function build() {
    buildCount += 1;
    missing = [];

    const context = strips;

    if (!context) return;

    storedSide = Math.min(side, context.maxSide);
    const next: StoredFrames = { build: buildCount, indexes: [], strip: context.open(storedSide) };
    let doneCount = 0;

    shown ??= next;
    await store(next, [...downloads.keys()].sort(byDistance), () => {
      doneCount += 1;
      // A build that starts over during the first load must not turn the loader back.
      loadedShare = Math.max(loadedShare, doneCount / sources.length);
      if (!isReady) onProgress(loadedShare);
    });

    if (isStale(next)) {
      // A lost context took its strip along. Deleting that again is an error in the new context,
      // and the next frame would be blamed for it.
      if (shown !== next && context === strips) next.strip.dispose();

      return;
    }

    if (shown !== next) {
      shown.strip.dispose();
      shown = next;
    }

    motion.redraw();
    motion.play();
    if (isReady) return;

    isReady = true;
    onReady(next.indexes.length === sources.length);
  }

  /** Asks again for the frames a broken connection left out. */
  async function recover() {
    if (!shown || missing.length === 0 || retryCount === maxRetries || Date.now() < retryAt) return;

    const lost = missing;

    missing = [];
    retryCount += 1;
    for (const { index, url } of sources) {
      // Once: the pause between two rounds takes the place of the pause between two attempts.
      if (lost.includes(index)) downloads.set(index, loadFrame(url, 1));
    }
    await store(shown, lost);
  }

  function setSide(nextSide: number) {
    side = nextSide;
    canvas.width = side;
    canvas.height = side;
  }

  const loseContext = (event: Event) => {
    // Without this the browser never restores it.
    event.preventDefault();
    buildCount += 1;
    strips = null;
    shown = null;
  };

  const restoreContext = () => {
    strips = openStrips();
    void build();
  };

  canvas.addEventListener("webglcontextlost", loseContext);
  canvas.addEventListener("webglcontextrestored", restoreContext);

  setSide(initialSide);
  void build();

  return {
    dispose: () => {
      controller.abort();
      clearTimeout(resizeTimer);
      motion.stop();
      canvas.removeEventListener("webglcontextlost", loseContext);
      canvas.removeEventListener("webglcontextrestored", restoreContext);
      shown?.strip.dispose();
      shown = null;
    },
    resize: (nextSide) => {
      if (nextSide === side) return;

      // A new size empties the canvas, so the picture is drawn again before anyone sees that. It
      // is a little soft: only frames stored at the size of the canvas are as sharp as the file.
      setSide(nextSide);
      motion.redraw();
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (strips && Math.min(side, strips.maxSide) !== storedSide) void build();
      }, resizePauseMs);
    },
    seek: (nextProgress) => {
      motion.seek(nextProgress * hatTimelineEnd);
      void recover();
    },
  };
}
