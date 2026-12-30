import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { createElement, type ReactNode } from "react";

import { OverlayProvider } from "@/shared/ui";

import { useCartDrawerState } from "./_drawer-state.hook.client";
import { CartProvider, useCart } from "./cart.provider.client";

function Storefront({ children }: { children: ReactNode }) {
  return createElement(OverlayProvider, null, createElement(CartProvider, null, children));
}

test("the drawer opens for the cart button and for an added product, and closes again", async () => {
  const page = await runFeature(() => ({ cart: useCart(), drawer: useCartDrawerState() }), {
    answers: { "GET /cart": { id: "c", items: [], subtotal: 0 }, "PUT /cart/items/7": { id: "c", items: [], subtotal: 0 } },
    cookie: "nexload_gid_set=1",
    within: Storefront,
  });

  assert.equal(page.now.drawer.isOpen, false);
  await page.act(({ cart }) => cart.openCart());
  assert.equal(page.now.drawer.isOpen, true);
  await page.act(({ drawer }) => drawer.closeCart({ isNavigating: true }));
  assert.equal(page.now.drawer.isOpen, false);
  await page.act(({ cart }) => cart.addItem({ quantity: 1, variantId: 7 }));
  assert.equal(page.now.drawer.isOpen, true);
  await page.close();
});
