import assert from "node:assert/strict";
import test from "node:test";

import { quotePricingItems } from "./pricing-resolver";

import type { PayloadRequest } from "payload";

test("pricing resolver batches tiers and prices across products", async () => {
  const calls: string[] = [];
  const req = {
    payload: {
      async find({ collection, }: { collection: string }) {
        calls.push(collection);
        if (collection === "pricing-tiers") {
          return {
            docs: [
              {
                active: true,
                id: 1,
                maximumQuantity: null,
                minimumQuantity: 2,
                product: 10,
              },
              {
                active: true,
                id: 2,
                maximumQuantity: null,
                minimumQuantity: 3,
                product: 20,
              },
            ],
          };
        }
        return {
          docs: [
            { pricingTier: 1, unitPrice: 90, variant: 101, },
            { pricingTier: 2, unitPrice: 180, variant: 201, },
          ],
        };
      },
    },
    user: null,
  } as unknown as PayloadRequest;

  const quote = await quotePricingItems(req, [
    { baseUnitPrice: 100, productId: 10, quantity: 2, variantId: 101, },
    { baseUnitPrice: 200, productId: 20, quantity: 3, variantId: 201, },
  ]);

  assert.deepEqual(calls, ["pricing-tiers", "pricing-tier-prices"]);
  assert.deepEqual(
    quote.lineQuotes.map((line) => line.effectiveUnitPrice),
    [90, 180],
  );
  assert.equal(quote.subtotal, 720);
});

test("pricing resolver returns base prices with one batch query when no tiers exist", async () => {
  let calls = 0;
  const req = {
    payload: {
      async find() {
        calls += 1;
        return { docs: [], };
      },
    },
    user: null,
  } as unknown as PayloadRequest;

  const quote = await quotePricingItems(req, [
    { baseUnitPrice: 100, productId: 10, quantity: 1, variantId: 101, },
  ]);

  assert.equal(calls, 1);
  assert.equal(quote.lineQuotes[0]?.pricingSource, "base");
  assert.equal(quote.subtotal, 100);
});
