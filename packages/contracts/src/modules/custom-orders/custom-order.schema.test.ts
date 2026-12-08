import assert from "node:assert/strict";
import test from "node:test";

import {
  createCustomOrderInputSchema,
  customOrderConflictSchema,
  customOrderPaymentPurposeSchema,
} from "./custom-order.schema";

const validInput = {
  addressId: 1,
  colors: [
    {
      code: "black",
      sizes: [
        { quantity: 12, sizeId: 1 },
        { quantity: 12, sizeId: 2 },
      ],
    },
  ],
  expectedDepositAmount: 1_500_000,
  expectedOrderTotal: 5_000_000,
  fabricId: 2,
  idempotencyKey: "11111111-1111-4111-8111-111111111111",
  modelId: 3,
  notes: "بسته‌بندی جداگانه برای هر سایز",
  placements: [
    { code: "front", methodId: 4 },
  ],
  shippingMethodId: 5,
};

test("createCustomOrderInputSchema accepts valid input with placements", () => {
  const result = createCustomOrderInputSchema.safeParse(validInput);

  assert.equal(result.success, true);
});

test("createCustomOrderInputSchema accepts empty placements array (plain hats)", () => {
  const result = createCustomOrderInputSchema.safeParse({
    ...validInput,
    placements: [],
  });

  assert.equal(result.success, true);
});

test("createCustomOrderInputSchema rejects duplicate colour codes", () => {
  const result = createCustomOrderInputSchema.safeParse({
    ...validInput,
    colors: [
      { code: "black", sizes: [{ quantity: 10, sizeId: 1 }] },
      { code: "black", sizes: [{ quantity: 10, sizeId: 2 }] },
    ],
  });

  assert.equal(result.success, false);
});

test("createCustomOrderInputSchema rejects duplicate placement codes", () => {
  const result = createCustomOrderInputSchema.safeParse({
    ...validInput,
    placements: [
      { code: "front", methodId: 4 },
      { code: "front", methodId: 5 },
    ],
  });

  assert.equal(result.success, false);
});

test("createCustomOrderInputSchema rejects size quantity 0", () => {
  const result = createCustomOrderInputSchema.safeParse({
    ...validInput,
    colors: [
      { code: "black", sizes: [{ quantity: 0, sizeId: 1 }] },
    ],
  });

  assert.equal(result.success, false);
});

test("createCustomOrderInputSchema rejects notes longer than 4000 characters", () => {
  const result = createCustomOrderInputSchema.safeParse({
    ...validInput,
    notes: "الف".repeat(4_001),
  });

  assert.equal(result.success, false);
});

test("customOrderConflictSchema accepts price-changed quote conflict", () => {
  const result = customOrderConflictSchema.safeParse({
    quote: {
      appliedTier: { discountBasisPoints: 500, minimumQuantity: 24 },
      capacity: 12,
      depositAmount: 1_500_000,
      goodsTotal: 5_000_000,
      kind: "quote",
      lines: [
        {
          colorCode: "black",
          fullBolts: true,
          lineTotal: 5_000_000,
          nextFullBolt: null,
          quantity: 24,
        },
      ],
      nextTier: null,
      orderTotal: 5_000_000,
      taxAddedToTotal: 0,
      taxAmount: 0,
      taxSnapshot: null,
      totalQuantity: 24,
    },
    reason: "price-changed",
  });

  assert.equal(result.success, true);
});

test("customOrderPaymentPurposeSchema accepts deposit and balance only", () => {
  assert.equal(customOrderPaymentPurposeSchema.safeParse("deposit").success, true);
  assert.equal(customOrderPaymentPurposeSchema.safeParse("balance").success, true);
  assert.equal(customOrderPaymentPurposeSchema.safeParse("full").success, false);
});
