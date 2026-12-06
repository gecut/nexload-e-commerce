import assert from "node:assert/strict";
import test from "node:test";

import { skippedCartItemSchema } from "./projection.schema";

test("a skipped cart item rejects an empty title", () => {
  assert.equal(skippedCartItemSchema.safeParse({ reason: "inactive", title: "", variantId: 1 }).success, false);
});

test("a skipped cart item accepts a non-empty title", () => {
  assert.equal(skippedCartItemSchema.safeParse({ reason: "inactive", title: "کلاه", variantId: 1 }).success, true);
});
