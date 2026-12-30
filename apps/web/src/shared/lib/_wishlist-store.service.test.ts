import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { createWishlistStore, type WishlistClient } from "./_wishlist-store.service";

const unauthorized = () => Promise.reject(new ORPCError("UNAUTHORIZED", { defined: true }));
const ids = (...productIds: number[]) => ({ productIds });
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A store on a fake shop that keeps the list of a member with product 7 on it, unless a test says otherwise. */
function setup(overrides: Partial<WishlistClient> = {}) {
  const calls: string[] = [];
  const list = new Set([7]);
  const page = { shown: true };
  const client: WishlistClient = {
    add: ({ productId }) => Promise.resolve(ids(...list.add(Number(productId)))),
    changed: () => {},
    currentUser: () => Promise.resolve({ id: 1 }),
    isGuest: () => false,
    isShown: () => page.shown,
    list: () => Promise.resolve(ids(...list)),
    remove: ({ productId }) => Promise.resolve((list.delete(Number(productId)), ids(...list))),
    ...overrides,
  };
  const store = createWishlistStore({
    ...client,
    add: (input) => (calls.push(`add ${input.productId}`), client.add(input)),
    changed: () => (calls.push("tell"), client.changed()),
    list: () => (calls.push("list"), client.list()),
    remove: (input) => (calls.push(`remove ${input.productId}`), client.remove(input)),
  });

  return { calls, list, page, store };
}

test("the hearts of a page share one list", async () => {
  const { calls, store } = setup();

  store.ensureLoaded();
  store.ensureLoaded();
  await settled();

  assert.deepEqual([store.isWished(7), store.isWished(8)], [true, false]);
  assert.deepEqual(calls, ["list"]);
});

test("a press on a heart whose list has not arrived adds, so a product that was wished before stays", async () => {
  const { list, store } = setup();

  assert.equal(await store.change(7, !store.isWished(7)), "added");
  assert.deepEqual([...list], [7]);
  assert.equal(store.isWished(7), true);
});

test("a press shows the whole list that the shop answers, also what another device did", async () => {
  const { list, store } = setup();

  store.ensureLoaded();
  await settled();
  list.add(9);
  await store.change(7, false);

  assert.deepEqual([store.isWished(7), store.isWished(9)], [false, true]);
});

test("a guest asks for the sign-in without a request", async () => {
  const { calls, store } = setup({ currentUser: unauthorized, isGuest: () => true });

  store.ensureLoaded();
  await settled();

  assert.equal(await store.change(7, true), "signed-out");
  assert.deepEqual(calls, []);
});

test("a session that ended empties the hearts", async () => {
  const { store } = setup({ add: unauthorized });

  store.ensureLoaded();
  await settled();

  assert.equal(await store.change(8, true), "signed-out");
  assert.equal(store.isWished(7), false);
});

test("two presses at once run one after the other, so an older answer never replaces a newer one", async () => {
  const answers: Array<() => void> = [];
  const { calls, store } = setup({
    add: ({ productId }) => new Promise((resolve) => answers.push(() => resolve(productId === 1 ? ids(1) : ids(2, 1)))),
  });
  const both = Promise.all([store.change(1, true), store.change(2, true)]);

  await settled();
  assert.deepEqual(calls, ["add 1"]);
  answers[0]?.();
  await settled();
  answers[1]?.();
  await both;

  assert.deepEqual([store.isWished(1), store.isWished(2)], [true, true]);
});

test("a refused press tells the caller, and the next press still works", async () => {
  let isDown = true;
  const { store } = setup({ add: () => (isDown ? Promise.reject(new TypeError("fetch failed")) : Promise.resolve(ids(7, 8))) });

  await assert.rejects(store.change(8, true), /fetch failed/u);
  isDown = false;

  assert.equal(await store.change(8, true), "added");
});

test("a list that was on its way during a press does not take the press back", async () => {
  const answers: Array<(value: { productIds: number[] }) => void> = [];
  const { store } = setup({ add: () => Promise.resolve(ids(8, 7)), list: () => new Promise((resolve) => answers.push(resolve)) });

  store.ensureLoaded();
  await settled();
  await store.change(8, true);
  answers[0]?.(ids(7));
  await settled();
  assert.equal(store.isWished(8), true);
  answers[1]?.(ids(8, 7));
  await settled();

  assert.equal(store.isWished(8), true);
});

test("a change is told to the other tabs, and a tab that hears of one reads the list when it is looked at", async () => {
  const { calls, list, page, store } = setup();

  store.subscribe(() => {});
  store.ensureLoaded();
  await settled();
  await store.change(8, true);
  assert.deepEqual(calls, ["list", "add 8", "tell"]);

  page.shown = false;
  list.delete(8);
  store.changedElsewhere();
  store.changedElsewhere();
  await settled();
  assert.equal(calls.length, 3);

  page.shown = true;
  store.pageShown();
  await settled();
  store.pageShown();
  await settled();

  assert.equal(store.isWished(8), false);
  assert.deepEqual(calls.slice(3), ["list"]);
});

test("a list that cannot be read again leaves the hearts as they are", async () => {
  let isDown = false;
  const { store } = setup({ list: () => (isDown ? Promise.reject(new TypeError("fetch failed")) : Promise.resolve(ids(7))) });

  store.subscribe(() => {});
  store.ensureLoaded();
  await settled();
  isDown = true;
  store.changedElsewhere();
  await settled();

  assert.equal(store.isWished(7), true);
});

test("a sign-in replaces the hearts of the member before", async () => {
  const { list, store } = setup();

  store.subscribe(() => {});
  store.ensureLoaded();
  await settled();
  store.signedOut();
  assert.equal(store.isWished(7), false);
  list.clear();
  list.add(8);
  store.signedIn();
  await settled();

  assert.deepEqual([store.isWished(7), store.isWished(8)], [false, true]);
});

test("a sign-in in another tab fills the hearts of a tab in the background once somebody looks at it", async () => {
  const { page, store } = setup();

  store.subscribe(() => {});
  page.shown = false;
  store.signedIn();
  await settled();
  assert.equal(store.isWished(7), false);
  page.shown = true;
  store.pageShown();
  await settled();

  assert.equal(store.isWished(7), true);
});

test("the list page reads the products of the store, and looks again when it opens", async () => {
  let shop = ids(7);
  const { store } = setup({ list: () => Promise.resolve(shop) });

  assert.equal(store.productIds(), null);
  store.ensureLoaded();
  await settled();
  const known = store.productIds();

  assert.deepEqual([...known ?? []], [7]);
  assert.equal(store.productIds(), known);
  shop = ids(7, 8);
  store.recheck();
  await settled();

  assert.deepEqual([...store.productIds() ?? []], [7, 8]);
});
