import assert from "node:assert/strict";
import test from "node:test";

import { type CheckoutClient, resolveCheckoutState } from "./_checkout-state";

function fakeClient(options: {
  items: unknown[];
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
  } as unknown as CheckoutClient;

  return { cart, client, previews };
}

test("resolveCheckoutState makes one preview call and keeps the server's selection", async () => {
  const preview = { addresses: [{ id: 1 }, { id: 2 }], selectedAddressId: 2, selectedShippingMethodId: 9 };
  const { cart, client, previews } = fakeClient({ items: [{ id: "line-1" }], preview });

  const state = await resolveCheckoutState(client);

  assert.deepEqual(previews, [{}]);
  assert.deepEqual(state, { addressId: "2", addresses: [{ id: 1 }, { id: 2 }], cart, preview, shippingMethodId: "9" });
});

test("resolveCheckoutState makes no preview for an empty cart", async () => {
  const preview = { addresses: [{ id: 1 }], selectedAddressId: 1, selectedShippingMethodId: 9 };
  const { cart, client, previews } = fakeClient({ items: [], preview });

  const state = await resolveCheckoutState(client);

  assert.deepEqual(state, { addressId: "", addresses: [], cart, preview: null, shippingMethodId: "" });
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
