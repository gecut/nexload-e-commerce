import type { HatPendingFrame } from "./_hat-frame-loader.util";

const maxCachedFrames = 32;
const maxPendingFrames = 6;

export function trimHatFrameCache(
  frames: Map<number, ImageBitmap>,
  currentFrame: number,
) {
  if (frames.size <= maxCachedFrames) {
    return;
  }

  const removableFrames = [...frames.keys()].sort(
    (a, b) => Math.abs(b - currentFrame) - Math.abs(a - currentFrame),
  );

  while (frames.size > maxCachedFrames && removableFrames.length > 0) {
    const index = removableFrames.shift();

    if (index === undefined) {
      break;
    }

    const bitmap = frames.get(index);

    if (!bitmap) {
      continue;
    }

    bitmap.close();
    frames.delete(index);
  }
}

export function pruneHatPendingFrames(
  pendingFrames: Map<number, HatPendingFrame>,
  currentFrame: number,
) {
  if (pendingFrames.size <= maxPendingFrames) {
    return;
  }

  const removableFrames = [...pendingFrames.keys()]
    .filter((index) => index !== currentFrame)
    .sort((a, b) => Math.abs(b - currentFrame) - Math.abs(a - currentFrame));

  while (
    pendingFrames.size > maxPendingFrames &&
    removableFrames.length > 0
  ) {
    const index = removableFrames.shift();

    if (index === undefined) {
      break;
    }

    const pending = pendingFrames.get(index);

    if (!pending) {
      continue;
    }

    pending.controller.abort();
    pendingFrames.delete(index);
  }
}
