import type { HatPendingFrame } from "./_hat-frame-loader.util";

import { observeHatCanvas } from "./_hat-canvas-observers.util";
import { closestHatFrame, drawHatFrame } from "./_hat-canvas.util";
import { pruneHatPendingFrames, trimHatFrameCache } from "./_hat-frame-cache.util";
import { loadHatFrame } from "./_hat-frame-loader.util";
import { hatLastFrameIndex } from "./_hat-frame-preload.util";
import {
  clampHatFrame,
  hatPreloadTargets,
  hatScrollProgress,
} from "./_hat-scroll-progress.util";

const maxDevicePixelRatio = 2;

export function createHatScrollSequence(
  canvas: HTMLCanvasElement,
  reducedMotion: boolean,
) {
  const context = canvas.getContext("2d");

  if (!context) return;

  let stopped = false;
  let isActive = true;

  let currentFrame = reducedMotion ? Math.floor(hatLastFrameIndex / 2) : 0;

  let previousFrame = currentFrame;

  let updateRaf: number | null = null;
  let drawRaf: number | null = null;

  let cssWidth = 0;
  let cssHeight = 0;

  let pixelWidth = 0;
  let pixelHeight = 0;

  const frames = new Map<number, ImageBitmap>();
  const pendingFrames = new Map<number, HatPendingFrame>();

  function resizeCanvas(width: number, height: number) {
    cssWidth = Math.max(1, width);
    cssHeight = Math.max(1, height);

    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      maxDevicePixelRatio,
    );

    const nextWidth = Math.max(1, Math.round(cssWidth * pixelRatio));

    const nextHeight = Math.max(1, Math.round(cssHeight * pixelRatio));

    if (pixelWidth === nextWidth && pixelHeight === nextHeight) {
      return;
    }

    pixelWidth = nextWidth;
    pixelHeight = nextHeight;

    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  function drawCurrentFrame() {
    const bitmap = closestHatFrame(frames, currentFrame);

    if (bitmap && !stopped && context) {
      drawHatFrame(context, bitmap, pixelWidth, pixelHeight);
    }
  }

  function scheduleDraw() {
    if (stopped || drawRaf !== null) {
      return;
    }

    drawRaf = window.requestAnimationFrame(() => {
      drawRaf = null;
      drawCurrentFrame();
    });
  }

  function loadFrame(index: number) {
    return loadHatFrame(clampHatFrame(index), {
      frames,
      isStopped: () => stopped,
      onFrameStored: (stored) => {
        trimHatFrameCache(frames, currentFrame);

        if (stored === currentFrame) {
          scheduleDraw();
        }
      },
      pendingFrames,
    });
  }

  function preloadFrames() {
    for (const frame of hatPreloadTargets(currentFrame, previousFrame)) {
      void loadFrame(frame);
    }

    pruneHatPendingFrames(pendingFrames, currentFrame);
  }

  function setCurrentFrame(nextFrame: number) {
    const normalized = clampHatFrame(nextFrame);

    if (normalized === currentFrame) {
      return;
    }

    previousFrame = currentFrame;
    currentFrame = normalized;

    trimHatFrameCache(frames, currentFrame);
    preloadFrames();
  }

  function update() {
    updateRaf = null;

    if (stopped || reducedMotion || !isActive) {
      return;
    }

    /*
     * تنها layout read اصلی در scroll cycle.
     * draw() دیگر getBoundingClientRect ندارد.
     */
    const rect = canvas.getBoundingClientRect();

    const progress = hatScrollProgress(rect);

    const nextFrame = Math.round(progress * hatLastFrameIndex);

    setCurrentFrame(nextFrame);

    /*
     * اگر فریم دقیق آماده نیست،
     * نزدیک‌ترین فریم موجود نمایش داده می‌شود.
     */
    drawCurrentFrame();
  }

  function scheduleUpdate() {
    if (stopped || reducedMotion || !isActive || updateRaf !== null) {
      return;
    }

    updateRaf = window.requestAnimationFrame(update);
  }

  /*
   * Initial canvas measurement.
   *
   * بعد از این مرحله ResizeObserver مسئول
   * اندازه CSS canvas است.
   */
  const initialRect = canvas.getBoundingClientRect();

  resizeCanvas(initialRect.width, initialRect.height);

  const disposeObservers = observeHatCanvas({
    canvas,
    onIntersect: (isIntersecting) => {
      isActive = isIntersecting;

      if (isActive) {
        preloadFrames();
        scheduleUpdate();
      }
    },
    onResize: (width, height) => {
      resizeCanvas(width, height);

      scheduleDraw();
      scheduleUpdate();
    },
    onViewportChange: (dimensionsChanged) => {
      if (dimensionsChanged) {
        resizeCanvas(cssWidth, cssHeight);
        scheduleDraw();
      }

      scheduleUpdate();
    },
    reducedMotion,
  });

  /*
   * Initial frame.
   */
  preloadFrames();

  if (reducedMotion) {
    scheduleDraw();
  } else {
    scheduleUpdate();
  }

  return () => {
    stopped = true;

    if (updateRaf !== null) {
      window.cancelAnimationFrame(updateRaf);
    }

    if (drawRaf !== null) {
      window.cancelAnimationFrame(drawRaf);
    }

    disposeObservers();

    for (const pending of pendingFrames.values()) {
      pending.controller.abort();
    }

    pendingFrames.clear();

    for (const bitmap of frames.values()) {
      bitmap.close();
    }

    frames.clear();
  };
}
