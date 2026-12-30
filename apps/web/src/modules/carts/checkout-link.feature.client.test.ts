import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import { CartProvider, useCart } from "./cart.provider.client";
import { useCartCheckoutLink } from "./checkout-link.feature.client";

/** A press on the link, and whether the browser was kept from following it. */
function pressOf(keys: Partial<Record<"altKey" | "ctrlKey" | "metaKey" | "shiftKey", boolean>> & { button?: number } = {}) {
  const press = {
    altKey: false,
    button: 0,
    ctrlKey: false,
    isStopped: false,
    metaKey: false,
    preventDefault: () => {
      press.isStopped = true;
    },
    shiftKey: false,
    ...keys,
  };

  return press;
}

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
  await page.act(({ link }) => link.run());
  assert.deepEqual(page.router, []);
  await page.act(() => save());

  assert.deepEqual(page.router, ["push /checkout"]);
  assert.deepEqual(page.gates, []);
  await page.close();
});

test("a guest signs in first and then goes to the checkout", async () => {
  const page = await runFeature(useCartCheckoutLink, { within: CartProvider });

  assert.equal(page.now.href, "/checkout");
  await page.act(({ run }) => run());
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["checkout"]);
  assert.deepEqual(page.router, []);
  await page.act(() => page.gates[0]?.onSignedIn());

  assert.deepEqual(page.router, ["push /checkout"]);
  await page.close();
});

test("a plain press on the link goes to the checkout without loading a whole page", async () => {
  const page = await runFeature(useCartCheckoutLink, { cookie: "nexload_sid_set=1", answers: { "GET /cart": saved }, within: CartProvider });
  const press = pressOf();

  await page.act(({ run }) => run(press));

  assert.equal(press.isStopped, true);
  assert.deepEqual(page.router, ["push /checkout"]);
  await page.close();
});

test("a press for a new tab or window stays with the browser", async () => {
  const page = await runFeature(useCartCheckoutLink, { within: CartProvider });

  for (const press of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }].map(pressOf)) {
    await page.act(({ run }) => run(press));
    assert.equal(press.isStopped, false);
  }

  assert.deepEqual(page.gates, []);
  assert.deepEqual(page.router, []);
  await page.close();
});
