import assert from "node:assert/strict";
import test from "node:test";

import { hasMobileBottomBar, hasMobileFilterBar, isCheckoutFlowPath } from "./chrome-routes.util";

test("only product pages, the cart and custom order lift the FAB", () => {
  assert.equal(hasMobileBottomBar("/shop/red-cap"), true);
  assert.equal(hasMobileBottomBar("/cart"), true);
  assert.equal(hasMobileBottomBar("/custom-order"), true);
  assert.equal(hasMobileBottomBar("/shop/c/caps"), false);
  assert.equal(hasMobileBottomBar("/shop/c"), false);
  assert.equal(hasMobileBottomBar("/shop"), false);
  assert.equal(hasMobileBottomBar("/"), false);
});

test("checkout and payment pages are the checkout flow", () => {
  assert.equal(isCheckoutFlowPath("/checkout"), true);
  assert.equal(isCheckoutFlowPath("/checkout/address"), true);
  assert.equal(isCheckoutFlowPath("/payment/result"), true);
  assert.equal(isCheckoutFlowPath("/profile"), false);
  assert.equal(isCheckoutFlowPath("/checkouts"), false);
});

test("only catalog listings carry the floating filter bar", () => {
  assert.equal(hasMobileFilterBar("/shop"), true);
  assert.equal(hasMobileFilterBar("/shop/"), true);
  assert.equal(hasMobileFilterBar("/shop/c/caps"), true);
  assert.equal(hasMobileFilterBar("/shop/c/caps/page/2"), true);
  assert.equal(hasMobileFilterBar("/shop/red-cap"), false);
  assert.equal(hasMobileFilterBar("/shop/c"), false);
  assert.equal(hasMobileFilterBar("/cart"), false);
  assert.equal(hasMobileFilterBar("/"), false);
});
