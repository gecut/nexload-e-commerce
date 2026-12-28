import assert from "node:assert/strict";
import test from "node:test";

import type { AnalyticsEvent } from "./_analytics-payload.util";

import { createAnalyticsQueue, type UmamiTracker } from "./_analytics-queue.service";

const view = (productId: number): AnalyticsEvent => ({ name: "view-product", productId });

function setup({ isOn = true, track }: { isOn?: boolean; track?: UmamiTracker["track"] } = {}) {
  const sent: unknown[] = [];
  let tracker: undefined | UmamiTracker;
  const queue = createAnalyticsQueue({ isOn, tracker: () => tracker });

  return {
    load: () => {
      tracker = { track: track ?? ((name, data) => sent.push([name, data])) };
    },
    queue,
    sent,
  };
}

test("events before the script is ready wait and leave in order, once", () => {
  const { load, queue, sent } = setup();

  queue.track(view(1));
  queue.track(view(2));
  assert.deepEqual(sent, []);
  load();
  queue.start();
  queue.start();
  queue.track(view(3));

  assert.deepEqual(sent, [1, 2, 3].map((productId) => ["view-product", { productId }]));
});

test("with statistics off nothing is kept and nothing is sent", () => {
  const { load, queue, sent } = setup({ isOn: false });

  queue.track(view(1));
  load();
  queue.start();
  queue.track(view(2));

  assert.deepEqual(sent, []);
});

test("a blocked script drops the waiting events and the later ones", () => {
  const { load, queue, sent } = setup();

  queue.track(view(1));
  queue.stop();
  queue.track(view(2));
  load();
  queue.start();

  assert.deepEqual(sent, []);
});

test("a blocker that answers with an empty script counts as blocked", () => {
  const { load, queue, sent } = setup();

  queue.track(view(1));
  queue.start();
  load();
  queue.start();

  assert.deepEqual(sent, []);
});

test("a script that never answers does not fill the memory", () => {
  const { load, queue, sent } = setup();

  for (let id = 1; id <= 100; id += 1) queue.track(view(id));
  load();
  queue.start();

  assert.equal(sent.length, 20);
});

test("a tracker that throws or rejects never reaches the shop", async () => {
  for (const track of [
    () => {
      throw new Error("tracker broke");
    },
    () => Promise.reject(new Error("network")),
  ]) {
    const { load, queue } = setup({ track });

    load();
    assert.doesNotThrow(() => queue.track(view(1)));
  }
  // An unhandled rejection would fail the run here.
  await new Promise((resolve) => setTimeout(resolve, 0));
});
