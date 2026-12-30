import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import { CartProvider, useCart } from "./cart.provider.client";
import { useCartSeed } from "./seed.feature.client";

const emptyCart = { id: "from-server", items: [], subtotal: 0 };

test("the cart that the server sent with the page shows without a call", async () => {
  const page = await runFeature(() => {
    useCartSeed(emptyCart);

    return useCart();
  }, { cookie: "nexload_gid_set=1", within: CartProvider });

  assert.equal(page.now.status, "ready");
  assert.equal(page.now.cart?.id, "from-server");
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a cart that the server could not read is an error and not an empty cart", async () => {
  const page = await runFeature(() => {
    useCartSeed(null);

    return useCart();
  }, { cookie: "nexload_gid_set=1", within: CartProvider });

  assert.equal(page.now.status, "error");
  assert.equal(page.now.cart, null);
  await page.close();
});
