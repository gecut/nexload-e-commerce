import assert from "node:assert/strict";
import test from "node:test";

import { cartLabel } from "./_cart-label";

test("an empty cart is named only by the cart", () => {
  assert.equal(cartLabel(0), "سبد خرید");
});

test("a filled cart names its item count in Persian digits", () => {
  assert.equal(cartLabel(3), "سبد خرید، ۳ کالا در سبد");
});
