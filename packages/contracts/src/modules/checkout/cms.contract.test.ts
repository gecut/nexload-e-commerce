import assert from "node:assert/strict";
import test from "node:test";

import { checkoutApiContract } from "./api.contract";
import { checkoutCmsContract } from "./cms.contract";

test("an order cannot be placed without the total the customer saw", () => {
  const input = {
    addressId: 1,
    customerId: 9,
    expectedTotal: 450_000,
    idempotencyKey: "11111111-1111-4111-8111-111111111111",
    shippingMethodId: 2,
  };

  for (const schema of [checkoutCmsContract.placeOrder.input, checkoutApiContract.placeOrder["~orpc"].inputSchema]) {
    assert.ok(schema);
    assert.equal(schema.safeParse(input).success, true);
    assert.equal(schema.safeParse({ ...input, expectedTotal: undefined, }).success, false);
  }
});
