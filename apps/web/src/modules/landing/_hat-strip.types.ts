import type { HatFrameMix } from "./_hat-timeline.util";

/** Every frame of the hat, decoded and ready to draw: showing one never waits for a decode. */
export type HatStrip = {
  dispose: () => void;
  draw: (picture: HatFrameMix) => void;
  /**
   * Copies the content box of a frame in; the caller still owns the bitmap. False when there is
   * no memory left for it.
   */
  store: (index: number, bitmap: ImageBitmap) => boolean;
};

export type HatStripFactory = {
  /** Frames are not stored larger than this; a larger canvas enlarges them. */
  maxSide: number;
  /** Starts an empty strip for a canvas of `side` pixels. */
  open: (side: number) => HatStrip;
};

export type HatCanvas = HTMLCanvasElement | OffscreenCanvas;
