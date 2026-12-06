import assert from "node:assert/strict";
import test from "node:test";

import { countSkippedByReason, type MergeVariant, planCartMerge } from "./merge-plan.util";

const variant = (overrides: Partial<MergeVariant>): MergeVariant => ({ active: true, productPublished: true, stockQuantity: 10, title: "کلاه", variantId: 1, ...overrides });

test("a guest line with no stock is dropped and reported, never written with quantity 0", () => {
  const plan = planCartMerge({ customerItems: [], guestItems: [{ itemId: 5, quantity: 2, variantId: 1 }], maxQuantityPerLine: 1000, unreadableTitles: new Map(), variants: [variant({ stockQuantity: 0 })] });

  assert.deepEqual(plan, { deleteItemIds: [5], moveItemIds: [], setQuantities: [], skipped: [{ reason: "out-of-stock", title: "کلاه", variantId: 1 }] });
});

test("an inactive variant is dropped; there is no 999 fallback", () => {
  const plan = planCartMerge({ customerItems: [], guestItems: [{ itemId: 5, quantity: 2, variantId: 1 }], maxQuantityPerLine: 1000, unreadableTitles: new Map(), variants: [variant({ active: false })] });

  assert.deepEqual(plan, { deleteItemIds: [5], moveItemIds: [], setQuantities: [], skipped: [{ reason: "inactive", title: "کلاه", variantId: 1 }] });
});

test("an unpublished product is dropped", () => {
  const plan = planCartMerge({ customerItems: [], guestItems: [{ itemId: 5, quantity: 2, variantId: 1 }], maxQuantityPerLine: 1000, unreadableTitles: new Map(), variants: [variant({ productPublished: false })] });

  assert.deepEqual(plan, { deleteItemIds: [5], moveItemIds: [], setQuantities: [], skipped: [{ reason: "unpublished", title: "کلاه", variantId: 1 }] });
});

test("a line of the same variant is folded and capped at stock", () => {
  const plan = planCartMerge({ customerItems: [{ itemId: 9, quantity: 8, variantId: 1 }], guestItems: [{ itemId: 5, quantity: 5, variantId: 1 }], maxQuantityPerLine: 1000, unreadableTitles: new Map(), variants: [variant({})] });

  assert.deepEqual(plan, { deleteItemIds: [5], moveItemIds: [], setQuantities: [{ itemId: 9, quantity: 10 }], skipped: [{ reason: "quantity-reduced", title: "کلاه", variantId: 1 }] });
});

test("a new line moves unchanged", () => {
  const plan = planCartMerge({ customerItems: [], guestItems: [{ itemId: 5, quantity: 2, variantId: 1 }], maxQuantityPerLine: 1000, unreadableTitles: new Map(), variants: [variant({})] });

  assert.deepEqual(plan, { deleteItemIds: [], moveItemIds: [5], setQuantities: [], skipped: [] });
});

test("the per-line maximum of the cart policy caps the quantity", () => {
  const plan = planCartMerge({ customerItems: [{ itemId: 9, quantity: 2, variantId: 1 }], guestItems: [{ itemId: 5, quantity: 2, variantId: 1 }], maxQuantityPerLine: 3, unreadableTitles: new Map(), variants: [variant({})] });

  assert.deepEqual(plan, { deleteItemIds: [5], moveItemIds: [], setQuantities: [{ itemId: 9, quantity: 3 }], skipped: [{ reason: "quantity-reduced", title: "کلاه", variantId: 1 }] });
});

test("a variant that is missing from the lookup is dropped as inactive with its looked-up title", () => {
  const plan = planCartMerge({ customerItems: [], guestItems: [{ itemId: 5, quantity: 2, variantId: 7 }], maxQuantityPerLine: 1000, unreadableTitles: new Map([[7, "کلاه زمستانی"]]), variants: [variant({})] });

  assert.deepEqual(plan, { deleteItemIds: [5], moveItemIds: [], setQuantities: [], skipped: [{ reason: "inactive", title: "کلاه زمستانی", variantId: 7 }] });
});

test("a variant row that is gone is dropped as inactive with the deleted-product label", () => {
  const plan = planCartMerge({ customerItems: [], guestItems: [{ itemId: 5, quantity: 2, variantId: 7 }], maxQuantityPerLine: 1000, unreadableTitles: new Map(), variants: [variant({})] });

  assert.deepEqual(plan, { deleteItemIds: [5], moveItemIds: [], setQuantities: [], skipped: [{ reason: "inactive", title: "محصول حذف‌شده", variantId: 7 }] });
});

test("a new line above the cap moves and is set to the cap", () => {
  const plan = planCartMerge({ customerItems: [], guestItems: [{ itemId: 5, quantity: 12, variantId: 1 }], maxQuantityPerLine: 1000, unreadableTitles: new Map(), variants: [variant({})] });

  assert.deepEqual(plan, { deleteItemIds: [], moveItemIds: [5], setQuantities: [{ itemId: 5, quantity: 10 }], skipped: [{ reason: "quantity-reduced", title: "کلاه", variantId: 1 }] });
});

test("a line of the same variant within the cap is folded without a report", () => {
  const plan = planCartMerge({ customerItems: [{ itemId: 9, quantity: 3, variantId: 1 }], guestItems: [{ itemId: 5, quantity: 2, variantId: 1 }], maxQuantityPerLine: 1000, unreadableTitles: new Map(), variants: [variant({})] });

  assert.deepEqual(plan, { deleteItemIds: [5], moveItemIds: [], setQuantities: [{ itemId: 9, quantity: 5 }], skipped: [] });
});

test("skipped lines are counted per reason without their titles", () => {
  const counts = countSkippedByReason([
    { reason: "out-of-stock", title: "الف", variantId: 1 },
    { reason: "out-of-stock", title: "ب", variantId: 2 },
    { reason: "quantity-reduced", title: "ج", variantId: 3 },
    { reason: "unpublished", title: "د", variantId: 4 },
  ]);

  assert.deepEqual(counts, { inactive: 0, outOfStock: 2, quantityReduced: 1, unpublished: 1 });
});
