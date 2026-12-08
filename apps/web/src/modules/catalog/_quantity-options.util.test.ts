import assert from "node:assert/strict";
import test from "node:test";

import { quantityOptions } from "./_quantity-options.util";

test("each threshold carries the best saving any product reaches there", () => {
  assert.deepEqual(
    quantityOptions([
      { minimumPrice: 100_000, quantityPrices: [{ minimumQuantity: 6, unitPrice: 90_000 }, { minimumQuantity: 24, unitPrice: 70_000 }] },
      { minimumPrice: 50_000, quantityPrices: [{ minimumQuantity: 6, unitPrice: 40_000 }] },
    ]),
    [
      { quantity: 6, savingPercent: 20 },
      { quantity: 24, savingPercent: 30 },
    ],
  );
});

test("no tiers and free products give no options", () => {
  assert.deepEqual(quantityOptions([{ minimumPrice: 0, quantityPrices: [{ minimumQuantity: 6, unitPrice: 0 }] }]), []);
  assert.deepEqual(quantityOptions([{ minimumPrice: 10, quantityPrices: [] }]), []);
});
