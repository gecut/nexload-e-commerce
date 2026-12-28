import assert from "node:assert/strict";
import test from "node:test";

import { cartProjectionSchema, skippedCartItemSchema } from "./projection.schema";

test("a skipped cart item rejects an empty title", () => {
  assert.equal(skippedCartItemSchema.safeParse({ reason: "inactive", title: "", variantId: 1 }).success, false);
});

test("a skipped cart item accepts a non-empty title", () => {
  assert.equal(skippedCartItemSchema.safeParse({ reason: "inactive", title: "کلاه", variantId: 1 }).success, true);
});

test("a cart line can have the sale price as its source, without a tier", () => {
  const line = {
    appliedTier: null,
    baseUnitPrice: 400_000,
    id: 1,
    lineTotal: 600_000,
    nextTier: null,
    pricingSource: "sale",
    product: { id: 5, image: null, slug: "cap", title: "کلاه" },
    quantity: 2,
    savingsAmount: 200_000,
    unitPrice: 300_000,
    variant: { id: 8, sku: "CAP-1", title: "مشکی" },
  };

  assert.equal(cartProjectionSchema.safeParse({ id: "1", items: [line], subtotal: 600_000 }).success, true);
});
