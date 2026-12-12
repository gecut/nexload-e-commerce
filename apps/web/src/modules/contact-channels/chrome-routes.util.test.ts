import assert from "node:assert/strict";
import test from "node:test";

import { isCheckoutFlowPath } from "./chrome-routes.util";

test("checkout and payment pages are the checkout flow", () => {
  assert.equal(isCheckoutFlowPath("/checkout"), true);
  assert.equal(isCheckoutFlowPath("/checkout/address"), true);
  assert.equal(isCheckoutFlowPath("/payment/result"), true);
  assert.equal(isCheckoutFlowPath("/profile"), false);
  assert.equal(isCheckoutFlowPath("/checkouts"), false);
});
