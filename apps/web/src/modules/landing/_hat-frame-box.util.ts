/** The frames are squares of this many pixels. */
export const hatFrameSide = 960;

/** The part of a frame the hat and its shadow ever touch; the rest is white in all 108 frames. */
export const hatContentBox = { height: 912, left: 144, top: 32, width: 704 } as const;

const evenCeil = (value: number) => 2 * Math.ceil(value / 2);

/**
 * The content box on a canvas of `side` pixels, on whole pixels so a stored frame is drawn one to
 * one. Sizes are even: colour is stored at half of the size.
 */
export function hatStoredBox(side: number) {
  const scale = side / hatFrameSide;
  const left = Math.floor(hatContentBox.left * scale);
  const top = Math.floor(hatContentBox.top * scale);

  return {
    height: evenCeil((hatContentBox.top + hatContentBox.height) * scale - top),
    left,
    top,
    width: evenCeil((hatContentBox.left + hatContentBox.width) * scale - left),
  };
}
