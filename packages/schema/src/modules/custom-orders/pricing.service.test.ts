import assert from "node:assert/strict";
import test from "node:test";

import {
  boltCapacity,
  computeBalance,
  CustomOrderPricingError,
  type CustomOrderPricingInput,
  fabricNeed,
  quoteCustomOrder,
  validateCustomOrderPricingConfig,
} from "./pricing.service";

const BASE_CONFIG: CustomOrderPricingInput["config"] = {
  depositRateBasisPoints: 3_000,
  fullBoltDiscountBasisPoints: 500,
  quantityTiers: [
    { discountBasisPoints: 1_000, minimumQuantity: 100 },
    { discountBasisPoints: 1_500, minimumQuantity: 500 },
  ],
  tax: { enabled: true, pricesIncludeTax: false, rateBasisPoints: 1_000 },
};

const BASE_INPUT: Omit<CustomOrderPricingInput, "colors"> = {
  config: BASE_CONFIG,
  fabric: { boltLengthCm: 4_000, boltPrice: 8_000_000 },
  model: { consumptionCm: 25, laborPrice: 150_000, minimumOrderQuantity: 100 },
  placementUnitPrices: [80_000],
};

function assertPricingError (fn: () => unknown, code: CustomOrderPricingError["code"]): void {
  assert.throws(
    fn,
    (error: unknown) => error instanceof CustomOrderPricingError && error.code === code,
  );
}

test("boltCapacity floors boltLengthCm / consumptionCm and throws INVALID_CAPACITY when 0", () => {
  assert.equal(boltCapacity(4_000, 25), 160);
  assertPricingError(() => boltCapacity(20, 25), "INVALID_CAPACITY");
});

test("quoteCustomOrder calculates single full-bolt color with tier, bolt discount, VAT, and deposit", () => {
  const quote = quoteCustomOrder({
    ...BASE_INPUT,
    colors: [{ colorCode: "black", quantity: 320 }],
  });

  assert.deepEqual(quote, {
    appliedTier: { discountBasisPoints: 1_000, minimumQuantity: 100 },
    capacity: 160,
    depositAmount: 25_280_640,
    goodsTotal: 76_608_000,
    kind: "quote",
    lines: [
      {
        colorCode: "black",
        fullBolts: true,
        lineTotal: 76_608_000,
        nextFullBolt: null,
        quantity: 320,
      },
    ],
    nextTier: { discountBasisPoints: 1_500, minimumQuantity: 500 },
    orderTotal: 84_268_800,
    taxAddedToTotal: 7_660_800,
    taxAmount: 7_660_800,
    taxSnapshot: { pricesIncludeTax: false, rateBasisPoints: 1_000 },
    totalQuantity: 320,
  });
});

test("quoteCustomOrder applies full-bolt discount per color independently", () => {
  const mixed = quoteCustomOrder({
    ...BASE_INPUT,
    colors: [
      { colorCode: "black", quantity: 300 },
      { colorCode: "white", quantity: 20 },
    ],
  });

  assert.equal(mixed.kind, "quote");
  assert.equal(mixed.lines[0]?.fullBolts, false);
  assert.equal(mixed.lines[0].lineTotal, 75_600_000);
  assert.equal(mixed.lines[1]?.fullBolts, false);
  assert.equal(mixed.lines[1].lineTotal, 5_040_000);
  assert.equal(mixed.goodsTotal, 80_640_000);

  const bothFull = quoteCustomOrder({
    ...BASE_INPUT,
    colors: [
      { colorCode: "black", quantity: 160 },
      { colorCode: "white", quantity: 160 },
    ],
  });

  assert.equal(bothFull.kind, "quote");
  assert.equal(bothFull.lines[0]?.fullBolts, true);
  assert.equal(bothFull.lines[1]?.fullBolts, true);
});

test("quoteCustomOrder computes nextFullBolt additionalQuantity and projectedUnitPrice", () => {
  const quote = quoteCustomOrder({
    ...BASE_INPUT,
    colors: [{ colorCode: "black", quantity: 140 }],
  });

  assert.equal(quote.kind, "quote");
  assert.deepEqual(quote.lines[0]?.nextFullBolt, {
    additionalQuantity: 20,
    projectedUnitPrice: 239_400,
  });
});

test("quoteCustomOrder returns below-minimum when totalQuantity is less than minimumOrderQuantity", () => {
  const quote = quoteCustomOrder({
    ...BASE_INPUT,
    colors: [{ colorCode: "black", quantity: 50 }],
  });

  assert.deepEqual(quote, {
    kind: "below-minimum",
    minimumOrderQuantity: 100,
    totalQuantity: 50,
  });
});

test("quoteCustomOrder allows empty placementUnitPrices (plain hats)", () => {
  const quote = quoteCustomOrder({
    ...BASE_INPUT,
    colors: [{ colorCode: "black", quantity: 100 }],
    placementUnitPrices: [],
  });

  assert.equal(quote.kind, "quote");
  assert.equal(quote.goodsTotal, 18_000_000);
});

test("quoteCustomOrder rounds lineTotal half-up", () => {
  const quote = quoteCustomOrder({
    colors: [{ colorCode: "black", quantity: 1 }],
    config: {
      depositRateBasisPoints: 10_000,
      fullBoltDiscountBasisPoints: 0,
      quantityTiers: [],
      tax: { enabled: false, pricesIncludeTax: false, rateBasisPoints: 0 },
    },
    fabric: { boltLengthCm: 2, boltPrice: 3 },
    model: { consumptionCm: 1, laborPrice: 0, minimumOrderQuantity: 1 },
    placementUnitPrices: [],
  });

  assert.equal(quote.kind, "quote");
  assert.equal(quote.lines[0]?.lineTotal, 2);
});

test("quoteCustomOrder selects appliedTier and nextTier at tier boundaries", () => {
  const inputFor = (quantity: number): CustomOrderPricingInput => ({
    ...BASE_INPUT,
    colors: [{ colorCode: "black", quantity }],
    model: { ...BASE_INPUT.model, minimumOrderQuantity: 1 },
  });

  const at99 = quoteCustomOrder(inputFor(99));
  const at100 = quoteCustomOrder(inputFor(100));
  const at320 = quoteCustomOrder(inputFor(320));
  const at499 = quoteCustomOrder(inputFor(499));
  const at500 = quoteCustomOrder(inputFor(500));

  assert.equal(at99.kind, "quote");
  assert.equal(at99.appliedTier, null);
  assert.deepEqual(at99.nextTier, { discountBasisPoints: 1_000, minimumQuantity: 100 });

  assert.equal(at100.kind, "quote");
  assert.deepEqual(at100.appliedTier, { discountBasisPoints: 1_000, minimumQuantity: 100 });

  assert.equal(at320.kind, "quote");
  assert.deepEqual(at320.nextTier, { discountBasisPoints: 1_500, minimumQuantity: 500 });

  assert.equal(at499.kind, "quote");
  assert.deepEqual(at499.appliedTier, { discountBasisPoints: 1_000, minimumQuantity: 100 });

  assert.equal(at500.kind, "quote");
  assert.deepEqual(at500.appliedTier, { discountBasisPoints: 1_500, minimumQuantity: 500 });
  assert.equal(at500.nextTier, null);
});

test("validateCustomOrderPricingConfig rejects duplicate tiers and out-of-range rates", () => {
  assertPricingError(
    () =>
      validateCustomOrderPricingConfig({
        ...BASE_CONFIG,
        quantityTiers: [
          { discountBasisPoints: 500, minimumQuantity: 100 },
          { discountBasisPoints: 1_000, minimumQuantity: 100 },
        ],
      }),
    "INVALID_TIER",
  );
  assertPricingError(
    () =>
      validateCustomOrderPricingConfig({
        ...BASE_CONFIG,
        quantityTiers: [{ discountBasisPoints: 0, minimumQuantity: 100 }],
      }),
    "INVALID_TIER",
  );
  assertPricingError(
    () =>
      validateCustomOrderPricingConfig({
        ...BASE_CONFIG,
        quantityTiers: [{ discountBasisPoints: 10_001, minimumQuantity: 100 }],
      }),
    "INVALID_TIER",
  );
  assertPricingError(
    () =>
      validateCustomOrderPricingConfig({
        ...BASE_CONFIG,
        depositRateBasisPoints: 0,
      }),
    "INVALID_RATE",
  );
});

test("computeBalance computes remaining balance and allows <= 0", () => {
  assert.equal(
    computeBalance({
      adjustmentTotal: -500_000,
      depositPaid: 25_280_640,
      orderTotal: 84_268_800,
      prepaidShipping: 300_000,
    }),
    58_788_160,
  );
  assert.equal(
    computeBalance({
      adjustmentTotal: -60_000_000,
      depositPaid: 30_000_000,
      orderTotal: 84_268_800,
      prepaidShipping: 0,
    }),
    -5_731_200,
  );
});

test("fabricNeed computes totalCm, fullBolts, and extraCm", () => {
  assert.deepEqual(
    fabricNeed({ boltLengthCm: 4_000, consumptionCm: 25, quantity: 180 }),
    { extraCm: 500, fullBolts: 1, totalCm: 4_500 },
  );
});
