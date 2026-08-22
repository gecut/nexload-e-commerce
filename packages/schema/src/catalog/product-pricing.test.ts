import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  PricingConfigurationError,
  quoteProductPricing,
  validatePricingTierRange,
  type ProductPricingItem,
  type PricingTier,
  type PricingTierPrice
} from "./product-pricing";

const productId = 10;
const firstVariantId = 101;
const secondVariantId = 102;

const tiers: PricingTier[] = [
  {
    id: 1,
    productId,
    minimumQuantity: 12,
    maximumQuantity: 23,
    active: true,
  },
  {
    id: 2,
    productId,
    minimumQuantity: 24,
    maximumQuantity: 99,
    active: true,
  },
  {
    id: 3,
    productId,
    minimumQuantity: 100,
    maximumQuantity: null,
    active: true,
  }
];

const tierPrices: PricingTierPrice[] = tiers.flatMap((tier) => [
  { pricingTierId: tier.id, variantId: firstVariantId, unitPrice: 1_000 - tier.id * 100, },
  { pricingTierId: tier.id, variantId: secondVariantId, unitPrice: 1_500 - tier.id * 100, }
]);

function quoteAtQuantity (quantity: number) {
  return quoteProductPricing(
    [{ productId, variantId: firstVariantId, quantity, baseUnitPrice: 1_000, }], tiers, tierPrices
  );
}

describe(
  "product pricing", () => {
    it(
      "selects tiers at exact lower and upper quantity boundaries", () => {
        const cases = [
          { quantity: 1, expectedTier: null, expectedPrice: 1_000, },
          { quantity: 11, expectedTier: null, expectedPrice: 1_000, },
          { quantity: 12, expectedTier: 1, expectedPrice: 900, },
          { quantity: 23, expectedTier: 1, expectedPrice: 900, },
          { quantity: 24, expectedTier: 2, expectedPrice: 800, },
          { quantity: 99, expectedTier: 2, expectedPrice: 800, },
          { quantity: 100, expectedTier: 3, expectedPrice: 700, }
        ];

        for (const testCase of cases) {
          const quote = quoteAtQuantity(testCase.quantity);
          assert.equal(
            quote.selectedTier?.id ?? null, testCase.expectedTier
          );
          assert.equal(
            quote.lineQuotes[0]?.effectiveUnitPrice, testCase.expectedPrice
          );
          assert.equal(
            quote.subtotal, testCase.quantity * testCase.expectedPrice
          );
        }
      }
    );

    it(
      "aggregates quantities across variants before applying variant-specific prices", () => {
        const items: ProductPricingItem[] = [
          { productId, variantId: firstVariantId, quantity: 7, baseUnitPrice: 1_000, },
          { productId, variantId: secondVariantId, quantity: 5, baseUnitPrice: 1_500, }
        ];

        const quote = quoteProductPricing(
          items, tiers, tierPrices
        );

        assert.equal(
          quote.selectedTier?.id, 1
        );
        assert.deepEqual(
          quote.lineQuotes.map((line) => ({
            variantId: line.variantId,
            effectiveUnitPrice: line.effectiveUnitPrice,
            pricingSource: line.pricingSource,
            appliedTier: line.appliedTier?.id ?? null,
            nextTier: line.nextTier?.id ?? null,
            savingsPerUnit: line.savingsPerUnit,
            lineTotal: line.lineTotal,
          })), [
            {
              variantId: firstVariantId,
              effectiveUnitPrice: 900,
              pricingSource: "tier",
              appliedTier: 1,
              nextTier: 2,
              savingsPerUnit: 100,
              lineTotal: 6_300,
            },
            {
              variantId: secondVariantId,
              effectiveUnitPrice: 1_400,
              pricingSource: "tier",
              appliedTier: 1,
              nextTier: 2,
              savingsPerUnit: 100,
              lineTotal: 7_000,
            }
          ]
        );
        assert.equal(
          quote.subtotal, 13_300
        );
      }
    );

    it(
      "does not silently fall back when an active tier lacks a variant price", () => {
        assert.throws(
          () => quoteProductPricing(
            [{ productId, variantId: secondVariantId, quantity: 12, baseUnitPrice: 1_500, }], tiers, tierPrices.filter((price) => !(
              price.pricingTierId === 1 && price.variantId === secondVariantId
            ))
          ), (error: unknown) => error instanceof PricingConfigurationError
            && error.code === "MISSING_TIER_PRICE"
        );
      }
    );

    it(
      "validates maximum quantity against minimum quantity outside canonical fields", () => {
        assert.throws(
          () => validatePricingTierRange({
            minimumQuantity: 12,
            maximumQuantity: 11,
          }), (error: unknown) => error instanceof PricingConfigurationError
            && error.code === "INVALID_TIER_RANGE"
        );
      }
    );

    it(
      "rejects non-positive and unsafe product or variant identifiers", () => {
        for (const invalidId of [
          0,
          Number.MAX_SAFE_INTEGER + 1
        ]) {
          assert.throws(
            () => quoteProductPricing(
              [
                {
                  productId: invalidId,
                  variantId: firstVariantId,
                  quantity: 1,
                  baseUnitPrice: 1_000,
                }
              ], [], []
            ), (error: unknown) => error instanceof PricingConfigurationError
              && error.code === "INVALID_ID"
          );
          assert.throws(
            () => quoteProductPricing(
              [
                {
                  productId,
                  variantId: invalidId,
                  quantity: 1,
                  baseUnitPrice: 1_000,
                }
              ], [], []
            ), (error: unknown) => error instanceof PricingConfigurationError
              && error.code === "INVALID_ID"
          );
        }

        assert.throws(
          () => quoteProductPricing(
            [{ productId, variantId: firstVariantId, quantity: 12, baseUnitPrice: 1_000, }], [{ ...tiers[0]!, id: 0, }], tierPrices
          ), (error: unknown) => error instanceof PricingConfigurationError
            && error.code === "INVALID_ID"
        );
      }
    );

    it(
      "rejects unsafe quantities and money values", () => {
        assert.throws(
          () => quoteProductPricing(
            [
              {
                productId,
                variantId: firstVariantId,
                quantity: Number.MAX_SAFE_INTEGER + 1,
                baseUnitPrice: 1_000,
              }
            ], tiers, tierPrices
          ), (error: unknown) => error instanceof PricingConfigurationError
            && error.code === "INVALID_QUANTITY"
        );
        assert.throws(
          () => quoteProductPricing(
            [
              {
                productId,
                variantId: firstVariantId,
                quantity: 1,
                baseUnitPrice: Number.MAX_SAFE_INTEGER + 1,
              }
            ], tiers, tierPrices
          ), (error: unknown) => error instanceof PricingConfigurationError
            && error.code === "INVALID_MONEY"
        );
      }
    );
  }
);
