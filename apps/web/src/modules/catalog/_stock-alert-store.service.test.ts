import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { createStockAlertStore, type StockAlertClient } from "./_stock-alert-store.service";

const unauthorized = () => Promise.reject(new ORPCError("UNAUTHORIZED", { defined: true }));
const refused = (reason: string) => () =>
  Promise.reject(new ORPCError("CONFLICT", { data: { reason }, defined: true }));
const ids = (...variantIds: number[]) => ({ variantIds });

/** A store on a fake API: a member with one request for variant 13, unless a test says otherwise. */
function setup(overrides: Partial<StockAlertClient> = {}) {
  const calls: string[] = [];
  const client: StockAlertClient = {
    create: () => Promise.resolve(ids(13, 14)),
    currentUser: () => Promise.resolve({ id: 1 }),
    list: () => Promise.resolve(ids(13)),
    remove: () => Promise.resolve(ids()),
    ...overrides,
  };
  const store = createStockAlertStore({
    create: (input) => (calls.push("create"), client.create(input)),
    currentUser: () => client.currentUser(),
    list: () => (calls.push("list"), client.list()),
    remove: (input) => (calls.push("remove"), client.remove(input)),
  });

  return { calls, store };
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

test("a member sees the requests of the list, and one list serves the page", async () => {
  const { calls, store } = setup();

  store.ensureLoaded();
  store.ensureLoaded();
  await settled();

  assert.deepEqual(store.snapshot(), { kind: "ready", variantIds: new Set([13]) });
  assert.deepEqual(calls, ["list"]);
});

test("a guest makes no list request, and a press asks for the sign-in without a request", async () => {
  const { calls, store } = setup({ currentUser: unauthorized });

  await store.reload();

  assert.deepEqual(store.snapshot(), { kind: "guest" });
  assert.equal(await store.request(13), "signed-out");
  assert.deepEqual(calls, []);
});

test("the request right after a sign-in is sent", async () => {
  let isMember = false;
  const { store } = setup({ currentUser: () => (isMember ? Promise.resolve({}) : unauthorized()) });

  await store.reload();
  isMember = true;
  store.signedIn();

  assert.equal(await store.request(14), "saved");
  assert.deepEqual(store.snapshot(), { kind: "ready", variantIds: new Set([13, 14]) });
});

test("a failed list is a failure, never «no request»", async () => {
  const { store } = setup({ list: () => Promise.reject(new TypeError("fetch failed")) });

  await store.reload();

  assert.deepEqual(store.snapshot(), { kind: "failed" });
});

test("a list that was on its way during a change does not take the change back", async () => {
  const answers: Array<(value: { variantIds: number[] }) => void> = [];
  const { store } = setup({
    create: () => Promise.resolve(ids(14)),
    list: () => new Promise((resolve) => answers.push(resolve)),
  });
  const loading = store.reload();

  await settled();
  await store.request(14);
  answers[0]?.(ids());
  await settled();
  assert.deepEqual(store.snapshot(), { kind: "ready", variantIds: new Set([14]) });

  answers[1]?.(ids(14));
  await loading;
  assert.deepEqual(store.snapshot(), { kind: "ready", variantIds: new Set([14]) });
});

test("a list of the member who just signed out is not shown", async () => {
  let isMember = true;
  const answers: Array<(value: { variantIds: number[] }) => void> = [];
  const { store } = setup({
    currentUser: () => (isMember ? Promise.resolve({}) : unauthorized()),
    list: () => new Promise((resolve) => answers.push(resolve)),
  });
  const loading = store.reload();

  await settled();
  isMember = false;
  store.signedOut();
  answers[0]?.(ids(13));
  await loading;

  assert.deepEqual(store.snapshot(), { kind: "guest" });
});

test("a refusal or a lost answer reads the list again, so the page shows what the shop holds", async () => {
  for (const [create, isRefusal] of [
    [refused("too-many"), true],
    [() => Promise.reject(new TypeError("fetch failed")), false],
  ] as const) {
    const { calls, store } = setup({ create });

    if (isRefusal) assert.equal(await store.request(14), "too-many");
    else await assert.rejects(store.request(14), TypeError);
    await settled();

    assert.deepEqual(calls, ["create", "list"]);
    assert.deepEqual(store.snapshot(), { kind: "ready", variantIds: new Set([13]) });
  }
});

test("when the shop stops offering the SMS, the offer goes away for every variant", async () => {
  const { store } = setup({ create: refused("not-offered") });

  assert.equal(await store.request(14), "not-offered");
  assert.deepEqual(store.snapshot(), { kind: "not-offered" });
});

test("a session that ended turns the member into a guest", async () => {
  const { store } = setup({ remove: unauthorized });

  await store.reload();

  assert.equal(await store.cancel(13), "signed-out");
  assert.deepEqual(store.snapshot(), { kind: "guest" });
});
