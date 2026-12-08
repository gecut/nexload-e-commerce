import assert from "node:assert/strict";
import test from "node:test";

import { isShippingMethodAvailableFor } from "./shipping-scope.util";

test("shipping availability matches the requested channel", () => {
  assert.equal(isShippingMethodAvailableFor({ availableIn: "storefront" }, "storefront"), true);
  assert.equal(isShippingMethodAvailableFor({ availableIn: "storefront" }, "custom-order"), false);
  assert.equal(isShippingMethodAvailableFor({ availableIn: "custom-order" }, "storefront"), false);
  assert.equal(isShippingMethodAvailableFor({ availableIn: "custom-order" }, "custom-order"), true);
  assert.equal(isShippingMethodAvailableFor({ availableIn: "both" }, "storefront"), true);
  assert.equal(isShippingMethodAvailableFor({ availableIn: "both" }, "custom-order"), true);
});
