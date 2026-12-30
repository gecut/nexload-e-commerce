import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { type CheckoutClient, resolveCheckoutState } from "./_state.service";

function fakeClient(options: {
  items: unknown[];
  /** The newest first; without them the shop does not answer. */
  orders?: { id: number; status: string }[];
  preview: {
    addresses: Array<{ id: number }>;
    selectedAddressId: number | null;
    selectedShippingMethodId: number | null;
  };
}) {
  const previews: unknown[] = [];
  const cart = { id: "cart-1", items: options.items };
  const client = {
    cart: { get: () => Promise.resolve(cart) },
    checkout: {
      preview: (input: unknown) => {
        previews.push(input);

        return Promise.resolve(options.preview);
      },
    },
    orders: { list: () => (options.orders ? Promise.resolve({ items: options.orders }) : Promise.reject(new TypeError("fetch failed"))) },
  } as unknown as CheckoutClient;

  return { cart, client, previews };
}

test("resolveCheckoutState makes one preview call and keeps the server's selection", async () => {
  const preview = { addresses: [{ id: 1 }, { id: 2 }], selectedAddressId: 2, selectedShippingMethodId: 9 };
  const { cart, client, previews } = fakeClient({ items: [{ id: "line-1" }], preview });

  const state = await resolveCheckoutState(client);

  assert.deepEqual(previews, [{}]);
  assert.deepEqual(state, {
    addressId: "2",
    addresses: [{ id: 1 }, { id: 2 }],
    cart,
    preview,
    previewFailure: null,
    shippingMethodId: "9",
    waitingOrderId: null,
  });
});

test("resolveCheckoutState makes no preview for an empty cart", async () => {
  const preview = { addresses: [{ id: 1 }], selectedAddressId: 1, selectedShippingMethodId: 9 };
  const { cart, client, previews } = fakeClient({ items: [], preview });

  const state = await resolveCheckoutState(client);

  assert.deepEqual(state, { addressId: "", addresses: [], cart, preview: null, previewFailure: null, shippingMethodId: "", waitingOrderId: null });
  assert.equal(previews.length, 0);
});

test("resolveCheckoutState keeps an addressless preview with empty selections", async () => {
  const preview = { addresses: [], selectedAddressId: null, selectedShippingMethodId: null };
  const { client, previews } = fakeClient({ items: [{ id: "line-1" }], preview });

  const state = await resolveCheckoutState(client);

  assert.equal(previews.length, 1);
  assert.deepEqual(state.addresses, []);
  assert.equal(state.addressId, "");
  assert.equal(state.shippingMethodId, "");
  assert.equal(state.preview, preview);
});

function rejectingClient(error: unknown) {
  const cart = { id: "cart-1", items: [{ id: "line-1" }] };
  const client = {
    cart: { get: () => Promise.resolve(cart) },
    checkout: { preview: () => Promise.reject(error) },
  } as unknown as CheckoutClient;

  return { cart, client };
}

test("a conflicting first preview keeps the cart and answers the readable conflict", async () => {
  const { cart, client } = rejectingClient(
    new ORPCError("CONFLICT", { defined: true, message: "درخواست با وضعیت فعلی سازگار نیست." }),
  );

  const state = await resolveCheckoutState(client);

  assert.deepEqual(state, {
    addressId: "",
    addresses: [],
    cart,
    preview: null,
    previewFailure: { kind: "conflict", message: "درخواست با وضعیت فعلی سازگار نیست." },
    shippingMethodId: "",
    waitingOrderId: null,
  });
});

test("another defined preview error answers a retryable failure with its message", async () => {
  const { client } = rejectingClient(
    new ORPCError("INTERNAL_SERVER_ERROR", { defined: true, message: "خطای پیش‌بینی‌نشده‌ای رخ داد." }),
  );

  const state = await resolveCheckoutState(client);

  assert.deepEqual(state.previewFailure, { kind: "failed", message: "خطای پیش‌بینی‌نشده‌ای رخ داد." });
});

test("an undefined preview error still rejects", async () => {
  const { client } = rejectingClient(new TypeError("fetch failed"));

  await assert.rejects(resolveCheckoutState(client), TypeError);
});

test("an empty cart leads to the order that still waits for its payment: the cart may have become that order", async () => {
  const preview = { addresses: [], selectedAddressId: null, selectedShippingMethodId: null };
  const read = (orders: { id: number; status: string }[]) => resolveCheckoutState(fakeClient({ items: [], orders, preview }).client);

  assert.equal((await read([{ id: 9, status: "cancelled" }, { id: 8, status: "pending-payment" }, { id: 7, status: "paid" }])).waitingOrderId, 8);
  assert.equal((await read([{ id: 7, status: "paid" }])).waitingOrderId, null);
});
