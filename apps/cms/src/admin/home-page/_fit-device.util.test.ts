import assert from "node:assert/strict";
import test from "node:test";

import { fitDevice } from "./_fit-device.util";

const phone = { height: 800, width: 400 };
const desktop = { height: 800, width: 1280 };

test("a device that fits keeps its true size", () => {
  assert.deepEqual(fitDevice({ height: 900, width: 700 }, phone), { size: phone, zoom: 1 });
});

test("a larger device shrinks by its tighter side, and its page keeps the width of the device", () => {
  assert.deepEqual(fitDevice({ height: 700, width: 640 }, desktop), { size: { height: 400, width: 640 }, zoom: 0.5 });
  assert.deepEqual(fitDevice({ height: 200, width: 640 }, phone), { size: { height: 200, width: 100 }, zoom: 0.25 });
});

test("a window that is closed has no size, so there is nothing to fit", () => {
  assert.equal(fitDevice({ height: 0, width: 0 }, phone), null);
});
