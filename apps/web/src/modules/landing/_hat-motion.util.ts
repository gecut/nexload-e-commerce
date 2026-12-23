import type { HatSpringState } from "./_hat-spring.util";

import { stepHatSpring } from "./_hat-spring.util";

export type HatMotionOptions = {
  /** Shows the hat at this moment of the turn. */
  draw: (time: number) => void;
  /** Runs the step once, at the next refresh of the display. */
  requestTick: (step: FrameRequestCallback) => void;
  /** The moment of the real frame closest to this one. */
  restAt: (time: number) => number;
  /** The moment to open at. */
  target: number;
};

export type HatMotion = {
  /** Draws until the hat rests. */
  play: () => void;
  redraw: () => void;
  seek: (target: number) => void;
  stop: () => void;
  target: () => number;
};

const firstStepMs = 1000 / 60;

/**
 * Glides the hat to where the scroll wants it. The hat always aims at a real frame, and the spring
 * makes one flow of them. So a picture is mixed on the way only, and when the scroll runs out the
 * hat never has to turn back to a real frame.
 */
export function createHatMotion({
  draw,
  requestTick,
  restAt,
  target: initialTarget,
}: HatMotionOptions): HatMotion {
  let target = initialTarget;
  let state: HatSpringState = { position: target, velocity: 0 };
  let isMoving = false;
  let isStopped = false;
  let steppedAt: number | null = null;

  function step(now: number) {
    if (isStopped) return;

    const rest = restAt(target);

    state = stepHatSpring(state, rest, steppedAt === null ? firstStepMs : now - steppedAt);
    isMoving = Math.abs(rest - state.position) >= 0.01 || Math.abs(state.velocity) >= 0.5;

    if (isMoving) {
      steppedAt = now;
      requestTick(step);
    } else {
      steppedAt = null;
      state = { position: rest, velocity: 0 };
    }

    draw(state.position);
  }

  function play() {
    if (isMoving || isStopped) return;

    isMoving = true;
    requestTick(step);
  }

  return {
    play,
    redraw: () => {
      draw(state.position);
    },
    seek: (nextTarget) => {
      if (nextTarget === target) return;

      target = nextTarget;
      play();
    },
    stop: () => {
      isStopped = true;
    },
    target: () => target,
  };
}
