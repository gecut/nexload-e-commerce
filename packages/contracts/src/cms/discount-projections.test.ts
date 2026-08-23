import assert from "node:assert/strict";
import test from "node:test";

import {
  cartQuoteSchema,
  checkoutPreviewSchema,
  orderDetailSchema
} from "./index";

const appliedDiscount = {
  discountAmount: 20_000,
  discountedSubtotal: 180_000,
  eligibleSubtotal: 200_000,
  scope: "products",
  status: "applied",
} as const;

test(
  "quotes a cart without exposing shipping or final payable amounts", () => {
    const quote = cartQuoteSchema.parse({
      discountResult: appliedDiscount,
      discountedSubtotal: 180_000,
      eligibleSubtotal: 200_000,
      id: "cart-1",
      items: [],
      subtotal: 250_000,
    });

    assert.equal(
      quote.discountResult.status, "applied"
    );
    assert.equal(
      "shippingAmount" in quote, false
    );
    assert.equal(
      "finalAmount" in quote, false
    );
  }
);

test(
  "returns typed discount rejection reasons from checkout preview", () => {
    const preview = checkoutPreviewSchema.parse({
      availableShippingMethods: [],
      discountAmount: 0,
      discountedSubtotal: 250_000,
      discountResult: {
        discountAmount: 0,
        discountedSubtotal: 250_000,
        eligibleSubtotal: 100_000,
        reason: "minimum-subtotal",
        scope: "categories",
        status: "rejected",
      },
      finalAmount: 250_000,
      shippingAmount: 0,
      subtotal: 250_000,
    });

    assert.deepEqual(
      preview.discountResult, {
        discountAmount: 0,
        discountedSubtotal: 250_000,
        eligibleSubtotal: 100_000,
        reason: "minimum-subtotal",
        scope: "categories",
        status: "rejected",
      }
    );
  }
);

test(
  "preserves discount eligibility facts in an order snapshot", () => {
    const snapshotSchema = orderDetailSchema.shape.discountSnapshot;
    const snapshot = snapshotSchema.parse({
      amount: 20_000,
      code: "summer",
      eligibleSubtotal: 200_000,
      kind: "percentage",
      scope: "products",
      value: 1_000,
    });

    assert.deepEqual(
      snapshot, {
        amount: 20_000,
        code: "summer",
        eligibleSubtotal: 200_000,
        kind: "percentage",
        scope: "products",
        value: 1_000,
      }
    );
    assert.equal(
      snapshotSchema.parse(null), null
    );
  }
);
