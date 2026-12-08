import assert from "node:assert/strict";
import test from "node:test";

import type { CartData, CartVariantId } from "./_state.service";

import { createCartLineQueue } from "./_sync.service";

type Call = {
  quantity: number;
  reject: (error: unknown) => void;
  resolve: (cart: CartData) => void;
  variantId: CartVariantId;
};

function controlledSend() {
  const calls: Call[] = [];
  const send = (variantId: CartVariantId, quantity: number) =>
    new Promise<CartData>((resolve, reject) => {
      calls.push({ quantity, reject, resolve, variantId });
    });

  return { calls, send };
}

const cart = (id: string): CartData => ({ id, items: [], subtotal: 0 });

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

test("a newer request replaces the waiting one, so only the last quantity is sent", async () => {
  const { calls, send } = controlledSend();
  const queue = createCartLineQueue(send);
  const first = queue.enqueue(7, 2, 1);
  const second = queue.enqueue(7, 3, 2);
  const third = queue.enqueue(7, 4, 3);
  await settle();
  assert.deepEqual(
    calls.map((call) => call.quantity),
    [2],
  );
  calls[0]?.resolve(cart("a"));
  await settle();
  assert.deepEqual(
    calls.map((call) => call.quantity),
    [2, 4],
  );
  calls[1]?.resolve(cart("b"));
  assert.deepEqual(await first, { cart: cart("a"), sequence: 1 });
  assert.deepEqual(await second, { cart: cart("b"), sequence: 3 });
  assert.deepEqual(await third, { cart: cart("b"), sequence: 3 });
  assert.equal(calls.length, 2);
});

test("calls run one at a time across variants, in arrival order", async () => {
  const { calls, send } = controlledSend();
  const queue = createCartLineQueue(send);
  void queue.enqueue(7, 1, 1);
  void queue.enqueue(8, 1, 2);
  void queue.enqueue(9, 1, 3);
  await settle();
  assert.deepEqual(
    calls.map((call) => call.variantId),
    [7],
  );
  calls[0]?.resolve(cart("a"));
  await settle();
  assert.deepEqual(
    calls.map((call) => call.variantId),
    [7, 8],
  );
  calls[1]?.resolve(cart("b"));
  await settle();
  assert.deepEqual(
    calls.map((call) => call.variantId),
    [7, 8, 9],
  );
});

test("a failed call rejects its requests and the queue keeps going", async () => {
  const { calls, send } = controlledSend();
  const queue = createCartLineQueue(send);
  const failed = queue.enqueue(7, 1, 1);
  const next = queue.enqueue(8, 1, 2);
  await settle();
  const error = new Error("down");
  calls[0]?.reject(error);
  await assert.rejects(failed, error);
  await settle();
  calls[1]?.resolve(cart("b"));
  assert.deepEqual(await next, { cart: cart("b"), sequence: 2 });
});

test("drain waits until every queued request has settled", async () => {
  const { calls, send } = controlledSend();
  const queue = createCartLineQueue(send);
  void queue.enqueue(7, 1, 1).catch(() => undefined);
  void queue.enqueue(8, 1, 2);
  let drained = false;
  const draining = queue.drain().then(() => {
    drained = true;
  });
  await settle();
  calls[0]?.reject(new Error("down"));
  await settle();
  assert.equal(drained, false);
  calls[1]?.resolve(cart("b"));
  await draining;
  assert.equal(drained, true);
  await queue.drain();
});
