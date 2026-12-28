import assert from "node:assert/strict";
import test from "node:test";

import { cartSavings } from "./_savings.util";

test("sale and quantity savings are counted apart", () => {
  assert.deepEqual(
    cartSavings([
      { pricingSource: "sale", savingsAmount: 40_000 },
      { pricingSource: "tier", savingsAmount: 150_000 },
      { pricingSource: "base", savingsAmount: 0 },
      { pricingSource: "sale", savingsAmount: 5_000 },
    ]),
    { sale: 45_000, tier: 150_000 },
  );
  assert.deepEqual(cartSavings([]), { sale: 0, tier: 0 });
});
