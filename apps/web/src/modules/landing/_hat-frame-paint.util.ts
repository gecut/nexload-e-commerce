import { hatContentBox, hatFrameSide, hatStoredBox } from "./_hat-frame-box.util";

/** A 2D canvas the size of the content box on a canvas of `side` pixels. */
export function createHatFrameContext(side: number) {
  const { height, width } = hatStoredBox(side);

  // A worker has no document, and an old browser has no OffscreenCanvas.
  if (typeof document === "undefined") {
    return new OffscreenCanvas(width, height).getContext("2d");
  }

  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  return canvas.getContext("2d");
}

/**
 * Paints a frame's content box at the size it has on a canvas of `side` pixels. The browser's own
 * canvas does the scaling: every engine shrinks a picture its own way, and the hat has to look
 * like any other picture there.
 */
export function paintHatFrame(
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  bitmap: ImageBitmap,
  side: number,
) {
  const scale = side / hatFrameSide;
  const box = hatStoredBox(side);

  // The stored box is a part of a pixel larger than the picture; that edge is white as well.
  context.fillStyle = "white";
  context.fillRect(0, 0, box.width, box.height);
  context.drawImage(
    bitmap,
    hatContentBox.left * scale - box.left,
    hatContentBox.top * scale - box.top,
    hatContentBox.width * scale,
    hatContentBox.height * scale,
  );
}
