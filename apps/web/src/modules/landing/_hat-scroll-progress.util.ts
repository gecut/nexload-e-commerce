import { hatLastFrameIndex } from "./_hat-frame-preload.util";

const viewportStart = 0.75;
const viewportEnd = 0.25;

const preloadForward = 4;
const preloadBackward = 2;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const clampHatFrame = (index: number) =>
  clamp(index, 0, hatLastFrameIndex);

export function hatScrollProgress(rect: DOMRect) {
  /*
   * Scroll ↓
   *
   * 0% ─────────────────
   * 25% ───── END ──────  frame 107
   *
   *
   * 75% ───── START ────  frame 0
   * 100% ────────────────
   *
   * The animation therefore only runs while the
   * canvas center travels through the middle 50%
   * of the viewport.
   */

  const viewportHeight =
    document.documentElement.clientHeight || window.innerHeight;

  const elementCenter = rect.top + rect.height / 2;

  const startPosition = viewportHeight * viewportStart;

  const endPosition = viewportHeight * viewportEnd;

  return clamp(
    (startPosition - elementCenter) / (startPosition - endPosition),
    0,
    1,
  );
}

export function hatPreloadTargets(currentFrame: number, previousFrame: number) {
  const direction =
    currentFrame === previousFrame
      ? 1
      : currentFrame > previousFrame
        ? 1
        : -1;

  const targets = new Set<number>();

  targets.add(currentFrame);

  for (let offset = 1; offset <= preloadForward; offset += 1) {
    targets.add(clampHatFrame(currentFrame + offset * direction));
  }

  for (let offset = 1; offset <= preloadBackward; offset += 1) {
    targets.add(clampHatFrame(currentFrame - offset * direction));
  }

  return targets;
}
