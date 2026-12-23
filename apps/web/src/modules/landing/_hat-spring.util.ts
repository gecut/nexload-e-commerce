export type HatSpringState = {
  position: number;
  /** Units per second. */
  velocity: number;
};

/** How far behind a steady scroll the hat runs. */
const responseMs = 100;

/**
 * One step of a critically damped spring, solved exactly: no overshoot, the same path at every
 * frame rate, and a long pause ends on the target.
 */
export function stepHatSpring(
  { position, velocity }: HatSpringState,
  target: number,
  elapsedMs: number,
): HatSpringState {
  const frequency = 2 / (responseMs / 1000);
  const elapsed = elapsedMs / 1000;
  const decay = Math.exp(-frequency * elapsed);
  const offset = position - target;
  const drift = (velocity + frequency * offset) * elapsed;

  return {
    position: target + (offset + drift) * decay,
    velocity: (velocity - frequency * drift) * decay,
  };
}
