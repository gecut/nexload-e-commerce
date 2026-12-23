import type { HatCanvas, HatStripFactory } from "./_hat-strip.types";

import { hatStoredBox } from "./_hat-frame-box.util";
import { createHatFrameContext, paintHatFrame } from "./_hat-frame-paint.util";

/** 108 frames at this side take about 80 MB, as much as the WebGL strip at full size. */
const maxStoredSide = 512;

/** For the few browsers with WebGL turned off: every frame waits decoded in its own canvas. */
export function openHatCanvas2d(canvas: HTMLCanvasElement): HatStripFactory | null {
  const context = canvas.getContext("2d");

  if (!context) return null;

  return {
    maxSide: maxStoredSide,
    open: (side) => {
      const box = hatStoredBox(side);
      const frames = new Map<number, HatCanvas>();

      const paint = (index: number, opacity: number) => {
        const frame = frames.get(index);

        if (!frame) return;
        const scale = canvas.width / side;

        context.globalAlpha = opacity;
        context.drawImage(
          frame,
          box.left * scale,
          box.top * scale,
          box.width * scale,
          box.height * scale,
        );
      };

      return {
        dispose: () => {
          frames.clear();
        },
        draw: ({ from, mix, to }) => {
          context.globalAlpha = 1;
          context.fillStyle = "white";
          context.fillRect(0, 0, canvas.width, canvas.height);
          paint(from, 1);
          if (mix > 0) paint(to, mix);
        },
        store: (index, bitmap) => {
          const frame = createHatFrameContext(side);

          if (!frame) return false;

          paintHatFrame(frame, bitmap, side);
          frames.set(index, frame.canvas);

          return true;
        },
      };
    },
  };
}
