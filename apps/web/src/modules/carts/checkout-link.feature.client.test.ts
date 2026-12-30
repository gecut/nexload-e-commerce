import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import { CartProvider, useCart } from "./cart.provider.client";
import { useCartCheckoutLink } from "./checkout-link.feature.client";

const saved = { id: "c", items: [], subtotal: 0 };

test("a member goes to the checkout when the last change of the cart is saved", async () => {
  let save = () => {};
  const page = await runFeature(() => ({ cart: useCart(), link: useCartCheckoutLink() }), {
    answers: {
      "GET /cart": saved,
      "PUT /cart/items/7": () => new Promise((resolve) => {
        save = () => resolve(saved);
      }),
    },
    cookie: "nexload_sid_set=1",
    within: CartProvider,
  });

  await page.act(({ cart }) => cart.addItem({ quantity: 1, variantId: 7 }));
  await page.act(({ link }) => link.goToCheckout());
  assert.deepEqual(page.router, []);
  await page.act(() => save());

  assert.deepEqual(page.router, ["push /checkout"]);
  assert.deepEqual(page.gates, []);
  await page.close();
});

test("a guest signs in first and then goes to the checkout", async () => {
  const page = await runFeature(useCartCheckoutLink, { within: CartProvider });

  await page.act(({ goToCheckout }) => goToCheckout());
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["checkout"]);
  assert.deepEqual(page.router, []);
  await page.act(() => page.gates[0]?.onSignedIn());

  assert.deepEqual(page.router, ["push /checkout"]);
  await page.close();
});
