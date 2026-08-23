import assert from "node:assert/strict";
import test from "node:test";

import { projectOrderItem } from "./order.operations";

const item = {
  id: 1,
  lineTotal: 200,
  pricingSnapshot: {
    baseUnitPrice: 100,
    effectiveUnitPrice: 100,
    maximumQuantity: null,
    minimumQuantity: null,
    source: "base",
    tierId: null,
  },
  productSnapshot: {
    options: null,
    productId: "product-1",
    sku: "SKU-1",
    slug: "product-1",
    title: "محصول",
    variantId: "variant-1",
    variantTitle: "پایه",
  },
  quantity: 2,
  unitPrice: 100,
} as const;

test("order item projection requires the persisted pricing snapshot", () => {
  assert.deepEqual(projectOrderItem(item as never).pricingSnapshot, {
    baseUnitPrice: 100,
    effectiveUnitPrice: 100,
    maximumQuantity: null,
    minimumQuantity: null,
    source: "base",
    tierId: null,
  });
  assert.throws(
    () => projectOrderItem({
      ...item,
      pricingSnapshot: { ...item.pricingSnapshot, source: null, },
    } as never),
    /source/,
  );
});
