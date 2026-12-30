import assert from "node:assert/strict";
import test from "node:test";

import type { CartData } from "./_state.types";

import {
  cartItemCount,
  cartPendingVariantIds,
  cartQuantityOf,
  cartReducer,
  initialCartState,
  visibleCart,
} from "./_state.service";

function cartWith(quantities: Record<number, number>): CartData {
  const items = Object.entries(quantities).map(([variantId, quantity]) => ({
    appliedTier: null,
    baseUnitPrice: 10,
    id: Number(variantId) * 100,
    lineTotal: 10 * quantity,
    nextTier: null,
    pricingSource: "base" as const,
    product: { id: 1, image: null, slug: "p", title: "P" },
    quantity,
    savingsAmount: 0,
    unitPrice: 10,
    variant: { id: Number(variantId), sku: "S", title: "V" },
  }));

  return {
    id: "cart",
    items,
    subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0),
  };
}

test("two fast adds accumulate instead of overwriting", () => {
  let state = cartReducer(initialCartState, {
    cart: cartWith({ 7: 1 }),
    type: "hydrated",
  });
  state = cartReducer(state, {
    quantity: cartQuantityOf(state, 7) + 1,
    sequence: 1,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, {
    quantity: cartQuantityOf(state, 7) + 1,
    sequence: 2,
    type: "quantity-requested",
    variantId: 7,
  });
  assert.equal(cartQuantityOf(state, 7), 3);
});

test("an older confirmation does not undo a newer request", () => {
  let state = cartReducer(initialCartState, {
    cart: cartWith({ 7: 1 }),
    type: "hydrated",
  });
  state = cartReducer(state, {
    quantity: 2,
    sequence: 1,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, {
    quantity: 3,
    sequence: 2,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, {
    cart: cartWith({ 7: 2 }),
    sequence: 1,
    type: "server-confirmed",
    variantId: 7,
  });
  assert.equal(cartQuantityOf(state, 7), 3);
  assert.equal(state.cart?.items[0]?.quantity, 2);
});

test("a removed line is not brought back by a late response", () => {
  let state = cartReducer(initialCartState, {
    cart: cartWith({ 7: 1 }),
    type: "hydrated",
  });
  state = cartReducer(state, {
    quantity: 2,
    sequence: 1,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, {
    quantity: 0,
    sequence: 2,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, {
    cart: cartWith({ 7: 2 }),
    sequence: 1,
    type: "server-confirmed",
    variantId: 7,
  });
  assert.equal(cartQuantityOf(state, 7), 0);
  assert.equal(visibleCart(state)?.items.length, 0);
  state = cartReducer(state, {
    cart: cartWith({}),
    sequence: 2,
    type: "server-confirmed",
    variantId: 7,
  });
  assert.equal(cartQuantityOf(state, 7), 0);
  assert.deepEqual(state.pending, {});
});

test("a failure of the latest request rolls back to the server value", () => {
  let state = cartReducer(initialCartState, {
    cart: cartWith({ 7: 1 }),
    type: "hydrated",
  });
  state = cartReducer(state, {
    quantity: 5,
    sequence: 1,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, {
    message: "failed",
    sequence: 1,
    type: "request-failed",
    variantId: 7,
  });
  assert.equal(cartQuantityOf(state, 7), 1);
  assert.equal(state.error, "failed");
  assert.deepEqual(state.pending, {});
});

test("a failure of an older request changes nothing", () => {
  let state = cartReducer(initialCartState, {
    cart: cartWith({ 7: 1 }),
    type: "hydrated",
  });
  state = cartReducer(state, {
    quantity: 2,
    sequence: 1,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, {
    quantity: 3,
    sequence: 2,
    type: "quantity-requested",
    variantId: 7,
  });
  const before = state;
  state = cartReducer(state, {
    message: "failed",
    sequence: 1,
    type: "request-failed",
    variantId: 7,
  });
  assert.equal(state, before);
  assert.equal(cartQuantityOf(state, 7), 3);
  assert.equal(state.error, null);
});

test("a failed load is an error state, not an empty cart", () => {
  const state = cartReducer(initialCartState, {
    message: "x",
    type: "load-failed",
  });
  assert.equal(state.status, "error");
  assert.equal(state.cart, null);
  assert.equal(state.error, "x");
});

test("a failed refresh keeps the known cart", () => {
  let state = cartReducer(initialCartState, {
    cart: cartWith({ 7: 1 }),
    type: "hydrated",
  });
  state = cartReducer(state, { message: "x", type: "load-failed" });
  assert.equal(state.status, "ready");
  assert.equal(cartQuantityOf(state, 7), 1);
  assert.equal(state.error, "x");
});

test("a replaced cart keeps pending requests and clears the error", () => {
  let state = cartReducer(initialCartState, {
    message: "x",
    type: "load-failed",
  });
  state = cartReducer(state, {
    quantity: 4,
    sequence: 1,
    type: "quantity-requested",
    variantId: 9,
  });
  state = cartReducer(state, { cart: cartWith({ 7: 1 }), type: "replaced" });
  assert.equal(state.status, "ready");
  assert.equal(state.error, null);
  assert.equal(cartQuantityOf(state, 9), 4);
});

test("cartItemCount counts confirmed lines and pending new variants", () => {
  let state = cartReducer(initialCartState, {
    cart: cartWith({ 7: 1, 8: 2 }),
    type: "hydrated",
  });
  state = cartReducer(state, {
    quantity: 4,
    sequence: 1,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, {
    quantity: 3,
    sequence: 2,
    type: "quantity-requested",
    variantId: 9,
  });
  assert.equal(cartItemCount(state), 4 + 2 + 3);
});

test("visibleCart overlays pending quantities on existing lines only", () => {
  let state = cartReducer(initialCartState, {
    cart: cartWith({ 7: 1, 8: 2 }),
    type: "hydrated",
  });
  state = cartReducer(state, {
    quantity: 4,
    sequence: 1,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, {
    quantity: 3,
    sequence: 2,
    type: "quantity-requested",
    variantId: 9,
  });
  const cart = visibleCart(state);
  assert.ok(cart);
  assert.deepEqual(
    cart.items.map((item) => [item.variant.id, item.quantity, item.lineTotal]),
    [
      [7, 4, 40],
      [8, 2, 20],
    ],
  );
  assert.equal(cart.subtotal, 60);
  assert.equal(visibleCart(initialCartState), null);
});

test("a server seed that arrives after the cart is ready does not overwrite it", () => {
  let state = cartReducer(initialCartState, {
    cart: cartWith({ 7: 1 }),
    type: "replaced",
  });
  state = cartReducer(state, {
    quantity: 0,
    sequence: 1,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, {
    cart: cartWith({}),
    sequence: 1,
    type: "server-confirmed",
    variantId: 7,
  });
  state = cartReducer(state, { cart: cartWith({ 7: 1 }), type: "hydrated" });
  assert.equal(cartQuantityOf(state, 7), 0);
  assert.equal(visibleCart(state)?.items.length, 0);
  assert.equal(cartItemCount(state), 0);
});

test("a server seed fills a cart whose client load failed", () => {
  let state = cartReducer(initialCartState, {
    message: "failed",
    type: "load-failed",
  });
  state = cartReducer(state, { cart: cartWith({ 7: 1 }), type: "hydrated" });
  assert.equal(state.status, "ready");
  assert.equal(state.error, null);
  assert.equal(cartQuantityOf(state, 7), 1);
});

test("a sign-out reset forgets the member cart, so the next mutation reloads it first", () => {
  let state = cartReducer(initialCartState, {
    cart: cartWith({ 7: 2 }),
    type: "hydrated",
  });
  state = cartReducer(state, {
    quantity: 3,
    sequence: 1,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, { type: "reset" });
  assert.deepEqual(state, initialCartState);
  assert.equal(cartQuantityOf(state, 7), 0);
  state = cartReducer(state, { cart: cartWith({ 8: 1 }), type: "hydrated" });
  assert.equal(state.status, "ready");
  assert.equal(cartQuantityOf(state, 8), 1);
});

test("cartPendingVariantIds lists the variants with a request in flight", () => {
  let state = cartReducer(initialCartState, {
    cart: cartWith({ 7: 1 }),
    type: "hydrated",
  });
  state = cartReducer(state, {
    quantity: 2,
    sequence: 1,
    type: "quantity-requested",
    variantId: 7,
  });
  state = cartReducer(state, {
    quantity: 1,
    sequence: 2,
    type: "quantity-requested",
    variantId: 9,
  });
  assert.deepEqual(cartPendingVariantIds(state), [7, 9]);
  state = cartReducer(state, {
    cart: cartWith({ 7: 2 }),
    sequence: 1,
    type: "server-confirmed",
    variantId: 7,
  });
  assert.deepEqual(cartPendingVariantIds(state), [9]);
});
