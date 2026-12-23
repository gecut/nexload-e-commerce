const viewportStart = 0.75;
const viewportEnd = 0.25;

/**
 * How far the hat has turned, 0 to 1: it turns while its centre crosses the middle half of the
 * viewport, from 75% down to 25%.
 *
 * `viewportHeight` is the height that ignores the phone's address bar, so the hat holds still
 * while the bar slides.
 */
export function hatScrollProgress(
  { height, top }: Pick<DOMRect, "height" | "top">,
  viewportHeight: number,
) {
  const start = viewportHeight * viewportStart;
  const end = viewportHeight * viewportEnd;
  const progress = (start - (top + height / 2)) / (start - end);

  return Math.min(1, Math.max(0, progress));
}
