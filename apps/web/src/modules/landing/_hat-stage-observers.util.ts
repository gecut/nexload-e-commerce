import { hatScrollProgress } from "./_hat-scroll-progress.util";

type HatStageObserverOptions = {
  onProgress: (progress: number) => void;
  onSide: (side: number) => void;
};

const maxDevicePixelRatio = 2;

/** Canvas pixels for a stage this wide. */
export const hatCanvasSide = (cssWidth: number) =>
  Math.max(1, Math.round(cssWidth * Math.min(window.devicePixelRatio || 1, maxDevicePixelRatio)));

/** Where the scroll has the hat now, 0 to 1. */
export const hatStageProgress = (stage: HTMLElement) =>
  hatScrollProgress(
    stage.getBoundingClientRect(),
    document.documentElement.clientHeight,
  );

/** Reports the size of the stage and its way through the viewport; returns the disposer. */
export function observeHatStage(
  stage: HTMLElement,
  { onProgress, onSide }: HatStageObserverOptions,
) {
  let isNear = false;
  let { width } = stage.getBoundingClientRect();

  const readProgress = () => {
    // Off screen nothing is measured. This is the only layout read of a scroll frame.
    if (isNear) onProgress(hatStageProgress(stage));
  };

  const onWindowResize = () => {
    // The pixel ratio changes without a size change when the window moves to another display.
    onSide(hatCanvasSide(width));
    readProgress();
  };

  const resizeObserver = new ResizeObserver(([entry]) => {
    if (!entry) return;

    ({ width } = entry.contentRect);
    onSide(hatCanvasSide(width));
    readProgress();
  });

  const intersectionObserver = new IntersectionObserver(
    ([entry]) => {
      isNear = entry?.isIntersecting ?? false;
      readProgress();
    },
    { rootMargin: "50% 0px" },
  );

  resizeObserver.observe(stage);
  intersectionObserver.observe(stage);
  window.addEventListener("resize", onWindowResize, { passive: true });
  window.addEventListener("scroll", readProgress, { passive: true });

  return () => {
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    window.removeEventListener("resize", onWindowResize);
    window.removeEventListener("scroll", readProgress);
  };
}
