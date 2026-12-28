import assert from "node:assert/strict";
import test from "node:test";

import {
  activeSale,
  minimumVariantTierPrice,
  PricingConfigurationError,
  type PricingConfigurationErrorCode,
  type ProductPricingItem,
  quoteVariantPricing,
  saleDiscountPercent,
  toVariantSale,
  validateVariantSale
} from "./product-pricing.service";

const startsAt = "2026-12-20T08:30:00.000Z";
const endsAt = "2026-12-25T20:30:00.000Z";
const during = new Date("2026-12-22T00:00:00.000Z");
const sale = { endsAt, price: 80_000, startsAt, };

const item: ProductPricingItem = {
  baseUnitPrice: 100_000,
  pricingTiers: [],
  quantity: 1,
  sale: null,
  variantId: 1,
};

function quoteLine(changes: Partial<ProductPricingItem>, now = during) {
  const line = quoteVariantPricing([{ ...item, ...changes, }], now).lineQuotes[0];

  assert.ok(line);

  return line;
}

const refusedWith = (code: PricingConfigurationErrorCode) => (error: unknown) =>
  error instanceof PricingConfigurationError && error.code === code;

test("a sale includes its first moment and excludes its last", () => {
  assert.equal(activeSale(sale, new Date("2026-12-20T08:29:59.999Z")), null);
  assert.equal(activeSale(sale, new Date(startsAt)), sale);
  assert.equal(activeSale(sale, new Date("2026-12-25T20:29:59.999Z")), sale);
  assert.equal(activeSale(sale, new Date(endsAt)), null);
  assert.equal(activeSale(null, during), null);
});

test("a variant has a sale only when all three values are there", () => {
  assert.deepEqual(toVariantSale({ salePrice: 80_000, saleFrom: startsAt, saleUntil: endsAt, }), sale);
  assert.equal(toVariantSale({}), null);
  assert.equal(toVariantSale({ salePrice: null, saleFrom: null, saleUntil: null, }), null);
  assert.equal(toVariantSale({ salePrice: null, saleFrom: startsAt, saleUntil: endsAt, }), null);
  assert.equal(toVariantSale({ salePrice: 80_000, saleFrom: startsAt, }), null);
  assert.equal(toVariantSale({ salePrice: 80_000, saleFrom: null, saleUntil: endsAt, }), null);
});

test("without a sale and a tier the normal price counts", () => {
  const line = quoteLine({ quantity: 3, });

  assert.equal(line.effectiveUnitPrice, 100_000);
  assert.equal(line.lineTotal, 300_000);
  assert.equal(line.pricingSource, "base");
  assert.equal(line.savingsPerUnit, 0);
});

test("an active sale gives the unit price", () => {
  const line = quoteLine({ quantity: 2, sale, });

  assert.equal(line.effectiveUnitPrice, 80_000);
  assert.equal(line.lineTotal, 160_000);
  assert.equal(line.pricingSource, "sale");
  assert.equal(line.savingsPerUnit, 20_000);
});

test("a sale outside its window changes nothing", () => {
  for (const now of [new Date("2026-12-19T00:00:00.000Z"), new Date(endsAt)]) {
    const line = quoteLine({ sale, }, now);

    assert.equal(line.effectiveUnitPrice, 100_000);
    assert.equal(line.pricingSource, "base");
  }
});

test("a sale below the tier price wins, and the line names no tier", () => {
  const line = quoteLine({ pricingTiers: [{ discountBasisPoints: 1_000, minimumQuantity: 5, }], quantity: 5, sale, });

  assert.equal(line.effectiveUnitPrice, 80_000);
  assert.equal(line.pricingSource, "sale");
  assert.equal(line.appliedTier, null);
});

test("a tier below the sale price wins, and it is computed from the normal price", () => {
  const tier = { discountBasisPoints: 3_000, minimumQuantity: 5, };
  const line = quoteLine({ pricingTiers: [tier], quantity: 5, sale, });

  assert.equal(line.effectiveUnitPrice, 70_000);
  assert.equal(line.pricingSource, "tier");
  assert.deepEqual(line.appliedTier, tier);
});

test("the sale wins when both prices are equal", () => {
  const line = quoteLine({ pricingTiers: [{ discountBasisPoints: 2_000, minimumQuantity: 5, }], quantity: 5, sale, });

  assert.equal(line.effectiveUnitPrice, 80_000);
  assert.equal(line.pricingSource, "sale");
  assert.equal(line.appliedTier, null);
});

test("a sale that is not below the normal price is no sale", () => {
  const line = quoteLine({ sale: { ...sale, price: 100_000, }, });

  assert.equal(line.effectiveUnitPrice, 100_000);
  assert.equal(line.pricingSource, "base");
});

test("the next tier is only one that costs less than the unit price of now", () => {
  const tenPercent = { discountBasisPoints: 1_000, minimumQuantity: 10, };
  const twentyPercent = { discountBasisPoints: 2_000, minimumQuantity: 20, };
  const thirtyPercent = { discountBasisPoints: 3_000, minimumQuantity: 50, };

  assert.deepEqual(quoteLine({ pricingTiers: [tenPercent, twentyPercent], }).nextTier, tenPercent);
  assert.equal(quoteLine({ pricingTiers: [tenPercent, twentyPercent], sale, }).nextTier, null);
  assert.deepEqual(quoteLine({ pricingTiers: [tenPercent, twentyPercent, thirtyPercent], sale, }).nextTier, thirtyPercent);
  assert.equal(quoteLine({ pricingTiers: [tenPercent], quantity: 10, }).nextTier, null);
});

test("the subtotal adds lines with different sources", () => {
  const quote = quoteVariantPricing([
    { ...item, quantity: 2, sale, },
    { ...item, pricingTiers: [{ discountBasisPoints: 3_000, minimumQuantity: 5, }], quantity: 5, sale, variantId: 2, },
    { ...item, variantId: 3, }
  ], during);

  assert.deepEqual(quote.lineQuotes.map(({ pricingSource, }) => pricingSource), ["sale", "tier", "base"]);
  assert.equal(quote.subtotal, 160_000 + 350_000 + 100_000);
});

test("a quote refuses a sale price that is no money", () => {
  for (const price of [-1, 80_000.5, Number.NaN]) {
    assert.throws(() => quoteLine({ sale: { ...sale, price, }, }), refusedWith("INVALID_MONEY"));
  }
});

test("the lowest tier price does not look at a sale", () => {
  assert.equal(minimumVariantTierPrice(100_000, []), null);
  assert.equal(minimumVariantTierPrice(100_000, [{ discountBasisPoints: 1_500, minimumQuantity: 10, }]), 85_000);
});

test("a variant may have a whole sale or none", () => {
  assert.doesNotThrow(() => { validateVariantSale({ price: 100_000, }); });
  assert.doesNotThrow(() => { validateVariantSale({ price: 100_000, saleFrom: null, salePrice: null, saleUntil: null, }); });
  assert.doesNotThrow(() => {
    validateVariantSale({ price: 100_000, saleFrom: startsAt, salePrice: 80_000, saleUntil: endsAt, });
  });
});

test("an unfinished or impossible sale is refused", () => {
  const whole = { price: 100_000, saleFrom: startsAt, salePrice: 80_000, saleUntil: endsAt, };
  const broken = [
    { ...whole, salePrice: null, },
    { ...whole, saleFrom: null, },
    { ...whole, saleUntil: undefined, },
    { ...whole, salePrice: 100_000, },
    { ...whole, salePrice: 120_000, },
    { ...whole, saleUntil: startsAt, },
    { ...whole, saleFrom: endsAt, saleUntil: startsAt, },
    { ...whole, saleFrom: "tomorrow", }
  ];

  for (const input of broken) {
    assert.throws(() => { validateVariantSale(input); }, refusedWith("INVALID_SALE"));
  }
  assert.throws(() => { validateVariantSale({ ...whole, salePrice: -1, }); }, refusedWith("INVALID_MONEY"));
});

test("the percent of a sale is whole, never says more than the truth, and is null when it is below one", () => {
  assert.equal(saleDiscountPercent(100_000, 80_000), 20);
  assert.equal(saleDiscountPercent(300_000, 200_000), 33);
  assert.equal(saleDiscountPercent(300_000, 100_000), 66);
  assert.equal(saleDiscountPercent(100_000, 99_600), null);
  assert.equal(saleDiscountPercent(100_000, 99_000), 1);
  assert.equal(saleDiscountPercent(100_000, 400), 99);
  assert.equal(saleDiscountPercent(100_000, 0), 100);
  assert.equal(saleDiscountPercent(9_007_199_254_740_991, 1), 99);
});

test("a sale price that is not below the price has no percent", () => {
  assert.equal(saleDiscountPercent(100_000, 100_000), null);
  assert.equal(saleDiscountPercent(100_000, 120_000), null);
  assert.equal(saleDiscountPercent(0, 0), null);
});

test("a sale may give the item for free, but a free item has no sale", () => {
  const free = quoteLine({ quantity: 3, sale: { ...sale, price: 0, }, });

  assert.equal(free.lineTotal, 0);
  assert.equal(free.pricingSource, "sale");
  assert.equal(quoteLine({ baseUnitPrice: 0, sale: { ...sale, price: 0, }, }).pricingSource, "base");
});

test("one Toman decides between a sale and a tier price that was rounded down", () => {
  // 20 percent below 99,999 is 79,999.2, so the tier price is 79,999.
  const priced = (price: number) => quoteLine({
    baseUnitPrice: 99_999,
    pricingTiers: [{ discountBasisPoints: 2_000, minimumQuantity: 5, }],
    quantity: 5,
    sale: { ...sale, price, },
  });

  assert.deepEqual([79_998, 79_999, 80_000].map((price) => priced(price).pricingSource), ["sale", "sale", "tier"]);
  assert.equal(priced(80_000).effectiveUnitPrice, 79_999);
});

test("the tier comes back at the moment the sale ends", () => {
  const tier = { discountBasisPoints: 1_000, minimumQuantity: 5, };
  const line = quoteLine({ pricingTiers: [tier], quantity: 5, sale, }, new Date(endsAt));

  assert.deepEqual(line.appliedTier, tier);
  assert.equal(line.effectiveUnitPrice, 90_000);
});
