import assert from "node:assert/strict";
import test from "node:test";

import type { CartData } from "./_state.types";

import { createCartLoader } from "./_loader.service";
import { type CartAction, cartReducer, type CartState, initialCartState } from "./_state.service";

const cartOf = (id: string) => ({ id, items: [], subtotal: 0 }) as unknown as CartData;
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A loader whose reads the test answers one by one. */
function setup({ drain = () => Promise.resolve() } = {}) {
  const reads: Array<{ fail: () => void; give: (id: string) => void }> = [];
  const page = { now: 0, shown: true };
  let state: CartState = initialCartState;
  const loader = createCartLoader({
    apply: (action: CartAction) => {
      state = cartReducer(state, action);
    },
    drain,
    isShown: () => page.shown,
    now: () => page.now,
    read: () =>
      new Promise((resolve, reject) => {
        reads.push({ fail: () => reject(new TypeError("fetch failed")), give: (id) => resolve(cartOf(id)) });
      }),
    readableError: () => "خطا",
  });

  return {
    loader,
    page,
    reads,
    state: () => state,
    async loaded() {
      const done = loader.load();

      await settled();
      reads.at(-1)?.give("first");
      await done;
    },
  };
}

test("one load serves every caller, and the cart is fresh after it", async () => {
  const { loader, reads, state } = setup();

  assert.equal(loader.isFresh(), false);
  const both = Promise.all([loader.load(), loader.load()]);

  await settled();
  assert.equal(reads.length, 1);
  reads[0]?.give("a");

  assert.deepEqual(await both, [true, true]);
  assert.equal(state().cart?.id, "a");
  assert.equal(loader.isFresh(), true);
});

test("a load waits for the changes on their way", async () => {
  let release = () => {};
  const { loader, reads } = setup({ drain: () => new Promise<void>((resolve) => { release = resolve; }) });
  const done = loader.load();

  await settled();
  assert.equal(reads.length, 0);
  release();
  await settled();
  reads[0]?.give("a");

  assert.equal(await done, true);
});

test("an answer from before a change is thrown away and the cart is read again", async () => {
  const { loader, reads, state } = setup();
  const done = loader.load();

  await settled();
  loader.changing();
  reads[0]?.give("old");
  await settled();
  assert.equal(state().cart, null);
  reads[1]?.give("new");
  await done;

  assert.equal(state().cart?.id, "new");
});

test("a change in another tab makes a tab that is looked at read at once", async () => {
  const { loader, loaded, reads } = setup();

  await loaded();
  loader.changedElsewhere();
  assert.equal(loader.isFresh(), false);
  await settled();

  assert.equal(reads.length, 2);
});

test("a tab in the background waits until somebody looks at it, however many changes it heard of", async () => {
  const { loader, loaded, page, reads, state } = setup();

  await loaded();
  page.shown = false;
  loader.changedElsewhere();
  loader.changedElsewhere();
  await settled();
  assert.equal(reads.length, 1);
  assert.equal(loader.isFresh(), false);

  page.shown = true;
  loader.pageShown(false);
  await settled();
  assert.equal(reads.length, 2);
  reads[1]?.give("second");
  await settled();

  assert.equal(state().cart?.id, "second");
  assert.equal(loader.isFresh(), true);
});

test("coming back to a tab reads the cart again only after a minute, or when the page comes out of the history", async () => {
  const { loader, loaded, page, reads } = setup();

  await loaded();
  page.now = 59_000;
  loader.pageShown(false);
  await settled();
  assert.equal(reads.length, 1);

  loader.pageShown(true);
  await settled();
  assert.equal(reads.length, 2);
  reads[1]?.give("second");
  await settled();

  page.now = 120_000;
  loader.pageShown(false);
  await settled();
  assert.equal(reads.length, 3);
});

test("a cart that came with the page counts as read", async () => {
  const { loader, page, reads } = setup();

  loader.seeded();
  assert.equal(loader.isFresh(), true);
  page.now = 10_000;
  loader.pageShown(false);
  await settled();

  assert.equal(reads.length, 0);
});

test("a load that fails keeps the cart, stays outdated and is tried again at the next look", async () => {
  const { loader, loaded, reads, state } = setup();

  await loaded();
  loader.changedElsewhere();
  await settled();
  reads[1]?.fail();
  await settled();
  assert.equal(state().cart?.id, "first");
  assert.equal(state().status, "ready");
  assert.equal(loader.isFresh(), false);

  loader.pageShown(false);
  await settled();
  assert.equal(reads.length, 3);
});

test("a read that fails because the session ended is asked once more, and never without end", async () => {
  const { loader, reads, state } = setup();
  const done = loader.load();

  // Each refused read ends the session once more, as an API that cannot clear the cookie would do.
  await settled();
  loader.changedElsewhere();
  reads[0]?.fail();
  await settled();
  loader.changedElsewhere();
  reads[1]?.fail();

  assert.equal(await done, false);
  await settled();
  assert.equal(reads.length, 2);
  assert.equal(state().status, "error");
});
