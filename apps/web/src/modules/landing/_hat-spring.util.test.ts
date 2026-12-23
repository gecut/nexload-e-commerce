import assert from "node:assert/strict";
import test from "node:test";

import { stepHatSpring } from "./_hat-spring.util";

const rest = { position: 0, velocity: 0 };

function run(targets: number[], stepMs: number) {
  let state = rest;

  return targets.map((target) => {
    state = stepHatSpring(state, target, stepMs);

    return state.position;
  });
}

test("a jump of the target starts and ends softly and never overshoots", () => {
  const path = run(Array.from({ length: 60 }, () => 34), 1000 / 60);
  const steps = path.map((position, index) => position - (path[index - 1] ?? 0));

  assert.ok(steps.every((step) => step >= 0), "moves one way");
  assert.ok(path.every((position) => position <= 34), "no overshoot");
  assert.ok(Math.max(...steps) < 6, "34 units at once become steps under 6");
  assert.ok(Math.abs((path.at(-1) ?? 0) - 34) < 0.01, "arrives");
});

test("the motion is the same at 60, 120 and 30 frames a second", () => {
  const at60 = run(Array.from({ length: 12 }, () => 100), 1000 / 60).at(-1);
  const at120 = run(Array.from({ length: 24 }, () => 100), 1000 / 120).at(-1);
  const at30 = run(Array.from({ length: 6 }, () => 100), 1000 / 30).at(-1);

  assert.ok(Math.abs((at60 ?? 0) - (at120 ?? 0)) < 1e-9);
  assert.ok(Math.abs((at60 ?? 0) - (at30 ?? 0)) < 1e-9);
});

test("a long pause lands on the target instead of jumping past it", () => {
  const { position, velocity } = stepHatSpring({ position: 10, velocity: 400 }, 90, 5000);

  assert.ok(Math.abs(position - 90) < 1e-9);
  assert.ok(Math.abs(velocity) < 1e-9);
});

test("a steady scroll is followed at a steady speed", () => {
  const path = run(Array.from({ length: 60 }, (_, index) => index * 2), 1000 / 60);
  const lastStep = (path.at(-1) ?? 0) - (path.at(-2) ?? 0);

  assert.ok(Math.abs(lastStep - 2) < 0.001);
});
