import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { newPaymentIntent, type PaymentClient, placeAndPay } from "./_place-and-pay.service";

type PlaceOrder = (input: { expectedTotal: number; idempotencyKey: string }) => Promise<{ id: number }>;

function fakeClient(placeOrder: PlaceOrder, createAttempt = () => Promise.resolve({ redirectUrl: "/gateway" })) {
  const orders: Array<{ expectedTotal: number; idempotencyKey: string }> = [];
  const attempts: unknown[] = [];
  const client = {
    checkout: {
      placeOrder: (input: { expectedTotal: number; idempotencyKey: string }) => {
        orders.push(input);

        return placeOrder(input);
      },
    },
    payments: {
      createAttempt: (input: unknown) => {
        attempts.push(input);

        return createAttempt();
      },
    },
  } as unknown as PaymentClient;

  return { attempts, client, orders };
}

const order = { addressId: 11, expectedTotal: 1_080_000, shippingMethodId: 31 };

test("the order carries the amount the customer confirmed, then goes to the gateway", async () => {
  const { attempts, client, orders } = fakeClient(() => Promise.resolve({ id: 5 }));
  const intent = newPaymentIntent();

  assert.deepEqual(await placeAndPay(client, intent, order), { kind: "redirect", url: "/gateway" });
  assert.deepEqual(orders, [{ ...order, idempotencyKey: intent.orderKey }]);
  assert.deepEqual(attempts, [{ idempotencyKey: intent.paymentKey, orderId: 5 }]);
});

test("a changed total starts no payment and the next confirmation keeps the key", async () => {
  let isFirst = true;
  const { attempts, client, orders } = fakeClient(() => {
    if (!isFirst) return Promise.resolve({ id: 5 });
    isFirst = false;

    return Promise.reject(new ORPCError("PRICE_CHANGED", { defined: true, status: 409 }));
  });
  const intent = newPaymentIntent();

  assert.deepEqual(await placeAndPay(client, intent, order), { kind: "price-changed" });
  assert.equal(attempts.length, 0);

  await placeAndPay(client, intent, { ...order, expectedTotal: 1_200_000 });
  assert.equal(orders[1]?.expectedTotal, 1_200_000);
  assert.equal(new Set(orders.map((sent) => sent.idempotencyKey)).size, 1);
});

test("a press after a lost answer sends the same key, so no second order is placed", async () => {
  let isFirst = true;
  const { client, orders } = fakeClient(() => {
    if (!isFirst) return Promise.resolve({ id: 5 });
    isFirst = false;

    return Promise.reject(new TypeError("fetch failed"));
  });
  const intent = newPaymentIntent();

  await assert.rejects(placeAndPay(client, intent, order), TypeError);
  await placeAndPay(client, intent, order);
  assert.equal(orders[0]?.idempotencyKey, orders[1]?.idempotencyKey);
});

test("a failed payment start keeps the placed order and only asks for the gateway again", async () => {
  let isFirst = true;
  const { attempts, client, orders } = fakeClient(() => Promise.resolve({ id: 5 }), () => {
    if (!isFirst) return Promise.resolve({ redirectUrl: "/gateway" });
    isFirst = false;

    return Promise.reject(new ORPCError("BAD_GATEWAY", { defined: true }));
  });
  const intent = newPaymentIntent();

  assert.deepEqual(await placeAndPay(client, intent, order), { kind: "payment-not-started", orderId: 5 });
  assert.deepEqual(await placeAndPay(client, intent, order), { kind: "redirect", url: "/gateway" });
  assert.equal(orders.length, 1);
  assert.equal(attempts.length, 2);
});

test("the placed order is announced once, before the gateway answers and not again on a retry", async () => {
  let placed = 0;
  let placedBeforeGateway = 0;
  const { client } = fakeClient(() => Promise.resolve({ id: 5 }), () => {
    placedBeforeGateway = placed;

    return Promise.reject(new ORPCError("BAD_GATEWAY", { defined: true }));
  });
  const intent = newPaymentIntent();
  const onPlaced = () => (placed += 1);

  await placeAndPay(client, intent, order, onPlaced);
  await placeAndPay(client, intent, order, onPlaced);
  assert.equal(placedBeforeGateway, 1);
  assert.equal(placed, 1);
});

test("a changed total announces no order", async () => {
  let placed = 0;
  const { client } = fakeClient(() => Promise.reject(new ORPCError("PRICE_CHANGED", { defined: true, status: 409 })));

  await placeAndPay(client, newPaymentIntent(), order, () => (placed += 1));
  assert.equal(placed, 0);
});

test("an order the shop refuses rejects and asks for no payment", async () => {
  const { attempts, client } = fakeClient(() => Promise.reject(new ORPCError("CONFLICT", { defined: true })));

  await assert.rejects(placeAndPay(client, newPaymentIntent(), order), ORPCError);
  assert.equal(attempts.length, 0);
});

test("a payment that has ended is replaced by one with a new key, and an open one is found again with the same key", async () => {
  const answers = [
    () => Promise.reject(new TypeError("fetch failed")),
    () => Promise.reject(new ORPCError("CONFLICT", { defined: true, status: 409 })),
    () => Promise.resolve({ redirectUrl: "/gateway" }),
  ];
  const { attempts, client, orders } = fakeClient(() => Promise.resolve({ id: 5 }), () => answers.shift()?.() ?? Promise.reject(new Error("too many calls")));
  const intent = newPaymentIntent();

  await placeAndPay(client, intent, order);
  assert.deepEqual(await placeAndPay(client, intent, order), { kind: "redirect", url: "/gateway" });
  const keys = (attempts as Array<{ idempotencyKey: string }>).map(({ idempotencyKey }) => idempotencyKey);

  assert.equal(keys.length, 3);
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[1], keys[2]);
  assert.equal(orders.length, 1);
});
