import assert from "node:assert/strict";
import test from "node:test";

import { type CheckoutClient, resolveCheckoutState } from "./_checkout-state";

type PreviewInput = { addressId: unknown; shippingMethodId?: unknown };

function fakeClient(options: {
  addresses: Array<{ id: number; isDefault: boolean }>;
  items: unknown[];
  shippingIds: number[];
}) {
  const previews: PreviewInput[] = [];
  const cart = { id: "cart-1", items: options.items };
  const client = {
    cart: { get: () => Promise.resolve(cart) },
    checkout: {
      preview: (input: PreviewInput) => {
        previews.push(input);

        return Promise.resolve({
          availableShippingMethods: options.shippingIds.map((id) => ({ id })),
          shippingMethodId: input.shippingMethodId ?? null,
        });
      },
    },
    customers: { listAddresses: () => Promise.resolve(options.addresses) },
  } as unknown as CheckoutClient;

  return { cart, client, previews };
}

test("resolveCheckoutState previews the default address with the first shipping method", async () => {
  const { client, previews } = fakeClient({
    addresses: [{ id: 1, isDefault: false }, { id: 2, isDefault: true }],
    items: [{ id: "line-1" }],
    shippingIds: [9, 10],
  });

  const state = await resolveCheckoutState(client);

  assert.equal(state.addressId, "2");
  assert.equal(state.shippingMethodId, "9");
  assert.deepEqual(previews, [{ addressId: 2 }, { addressId: 2, shippingMethodId: 9 }]);
  assert.deepEqual(state.preview, { availableShippingMethods: [{ id: 9 }, { id: 10 }], shippingMethodId: 9 });
});

test("resolveCheckoutState makes no preview for an empty cart", async () => {
  const { cart, client, previews } = fakeClient({ addresses: [{ id: 1, isDefault: true }], items: [], shippingIds: [9] });

  const state = await resolveCheckoutState(client);

  assert.deepEqual(state, { addressId: "", addresses: [{ id: 1, isDefault: true }], cart, preview: null, shippingMethodId: "" });
  assert.equal(previews.length, 0);
});

test("resolveCheckoutState makes no preview without an address", async () => {
  const { client, previews } = fakeClient({ addresses: [], items: [{ id: "line-1" }], shippingIds: [9] });

  const state = await resolveCheckoutState(client);

  assert.equal(state.preview, null);
  assert.equal(previews.length, 0);
});

test("resolveCheckoutState keeps the first preview when no shipping method is available", async () => {
  const { client, previews } = fakeClient({ addresses: [{ id: 1, isDefault: true }], items: [{ id: "line-1" }], shippingIds: [] });

  const state = await resolveCheckoutState(client);

  assert.equal(state.shippingMethodId, "");
  assert.equal(previews.length, 1);
  assert.deepEqual(state.preview, { availableShippingMethods: [], shippingMethodId: null });
});
