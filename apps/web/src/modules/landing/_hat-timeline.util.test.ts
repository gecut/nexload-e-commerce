import assert from "node:assert/strict";
import test from "node:test";

import {
  hatFrameCount,
  hatFrameMix,
  hatTimelineEnd,
  nearestHatFrameTime,
} from "./_hat-timeline.util";

const allFrames = Array.from({ length: hatFrameCount }, (_, index) => index);

test("the 108 frames span the 144-frame clip they were cut from", () => {
  assert.equal(hatFrameCount, 108);
  assert.equal(hatTimelineEnd, 143);
});

test("the first and the last moment show the first and the last frame alone", () => {
  assert.deepEqual(hatFrameMix(allFrames, 0), { from: 0, to: 0, mix: 0 });
  assert.deepEqual(hatFrameMix(allFrames, 143), { from: 107, to: 107, mix: 0 });
});

test("a moment that was exported shows its own frame, untouched", () => {
  // The export kept source frames 0, 1, 3, 4, 5, 7, 8, 9, 11 and so on.
  assert.deepEqual(hatFrameMix(allFrames, 3), { from: 2, to: 2, mix: 0 });
  assert.deepEqual(hatFrameMix(allFrames, 11), { from: 8, to: 8, mix: 0 });
});

test("a dropped source frame is half of each neighbour", () => {
  assert.deepEqual(hatFrameMix(allFrames, 2), { from: 1, to: 2, mix: 0.5 });
  assert.deepEqual(hatFrameMix(allFrames, 6), { from: 4, to: 5, mix: 0.5 });
});

test("frames far apart are never mixed: the closer one shows alone", () => {
  assert.deepEqual(hatFrameMix([0, 1, 4, 5], 2.9), { from: 1, to: 1, mix: 0 });
  assert.deepEqual(hatFrameMix([0, 1, 4, 5], 3.1), { from: 4, to: 4, mix: 0 });
});

test("a moment outside the loaded frames holds the closest loaded one", () => {
  assert.deepEqual(hatFrameMix([2, 3], 0), { from: 2, to: 2, mix: 0 });
  assert.deepEqual(hatFrameMix([2, 3], 143), { from: 3, to: 3, mix: 0 });
});

test("no loaded frame means nothing to show", () => {
  assert.equal(hatFrameMix([], 10), null);
  assert.equal(nearestHatFrameTime([], 10), 10);
});

test("the hat rests on a real frame", () => {
  assert.equal(nearestHatFrameTime(allFrames, 2.6), 3);
  assert.equal(nearestHatFrameTime(allFrames, 1.4), 1);
  assert.equal(nearestHatFrameTime(allFrames, 142.8), 143);
});
