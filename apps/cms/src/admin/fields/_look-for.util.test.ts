import assert from "node:assert/strict";
import test, { afterEach, beforeEach, mock } from "node:test";

import { lookFor } from "./_look-for.util";

beforeEach(() => {
  mock.timers.enable({ apis: ["setInterval"] });
});

afterEach(() => {
  mock.timers.reset();
});

/** Looks five times, 100 ms apart, for a mark that is drawn before the given look. */
function start(drawnAtLook: number) {
  const page = new EventTarget();
  const found: string[] = [];
  let looks = 0;
  const stop = lookFor(
    () => {
      looks += 1;

      return looks >= drawnAtLook ? "mark" : undefined;
    },
    (mark) => {
      found.push(mark);
    },
    { every: 100, page, times: 5 },
  );

  return { found, looks: () => looks, page, stop };
}

test("a mark that is drawn late is found once, and the looks end", () => {
  const { found, looks } = start(3);

  mock.timers.tick(299);
  assert.deepEqual(found, []);
  mock.timers.tick(1);
  assert.deepEqual(found, ["mark"]);
  mock.timers.tick(1000);
  assert.deepEqual(found, ["mark"]);
  assert.equal(looks(), 3);
});

test("a mark that never comes is looked for five times", () => {
  const { found, looks } = start(6);

  mock.timers.tick(2000);
  assert.deepEqual(found, []);
  assert.equal(looks(), 5);
});

for (const type of ["pointerdown", "keydown"]) {
  test(`a person who has gone on (${type}) keeps the focus`, () => {
    const { found, looks, page } = start(3);

    mock.timers.tick(200);
    page.dispatchEvent(new Event(type));
    mock.timers.tick(1000);
    assert.deepEqual(found, []);
    assert.equal(looks(), 2);
  });
}

test("a page that is gone is not looked at", () => {
  const { found, looks, stop } = start(1);

  stop();
  mock.timers.tick(1000);
  assert.deepEqual(found, []);
  assert.equal(looks(), 0);
});
