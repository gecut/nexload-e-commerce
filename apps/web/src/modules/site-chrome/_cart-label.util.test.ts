import assert from "node:assert/strict";
import test from "node:test";

import { formatCartLabel } from "./_cart-label.util";

test("an empty cart is named only by the cart", () => {
  assert.equal(formatCartLabel(0), "سبد خرید");
});

test("a filled cart names its item count in Persian digits", () => {
  assert.equal(formatCartLabel(3), "سبد خرید، ۳ کالا در سبد");
});
