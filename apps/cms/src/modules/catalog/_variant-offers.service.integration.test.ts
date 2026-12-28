import type { Payload } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { sql } from "@payloadcms/db-postgres/drizzle";

import type { ProductVariant } from "../../generated/payload-types";

import { createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const START = "2026-12-27T12:00:00.000Z";
const END = "2026-12-27T14:00:00.000Z";
const sale = (salePrice: number) => ({ saleFrom: START, salePrice, saleUntil: END, });
const tier = (minimumQuantity: number, discountBasisPoints: number) => ({ discountBasisPoints, minimumQuantity, });

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { readPostgres } = await import("@/shared/lib");
  const { quoteVariantLines } = await import("./pricing.service");
  const { variantOffers } = await import("./_variant-offers.service");

  async function offer(variant: ProductVariant, now: Date) {
    const product = typeof variant.product === "number" ? variant.product : variant.product.id;
    const [row] = await readPostgres<{ on_sale: boolean; unit_price: string }>(database, sql`
      SELECT unit_price, on_sale FROM (${variantOffers(now)}) AS offer WHERE product_id = ${product}
    `);

    return row && { onSale: row.on_sale, unitPrice: Number(row.unit_price), };
  }

  // The price list and the shop list must never disagree with the price rule of the cart.
  test("the price of one piece in SQL is the one of the price rule, before, in and after a sale", async () => {
    const variants: ProductVariant[] = [];

    for (const fields of [
      { price: 99_999, },
      { price: 99_999, ...sale(80_000), },
      { price: 99_999, pricingTiers: [tier(1, 1_234)], },
      { price: 99_999, pricingTiers: [tier(2, 5_000)], ...sale(98_000), },
      { price: 100_000, pricingTiers: [tier(1, 1_000), tier(5, 9_000)], ...sale(90_000), },
      { price: 100_000, pricingTiers: [tier(1, 1_000)], ...sale(90_001), },
      { price: 100_000, ...sale(0), }
    ]) variants.push(await createFixtureVariant(database, { stockQuantity: 1, variant: fields, }));

    for (const time of ["2026-12-27T11:59:59.999Z", START, "2026-12-27T13:59:59.999Z", END]) {
      const now = new Date(time);

      for (const variant of variants) {
        const line = quoteVariantLines([{ quantity: 1, variant, }], now).lineQuotes[0];

        assert.deepEqual(
          await offer(variant, now),
          { onSale: line?.pricingSource === "sale", unitPrice: line?.effectiveUnitPrice, },
          `price ${variant.price}, sale ${variant.salePrice} at ${time}`,
        );
      }
    }
  });

  test("a variant that is switched off has no offer", async () => {
    const variant = await createFixtureVariant(database, { active: false, stockQuantity: 1, });

    assert.equal(await offer(variant, new Date(START)), undefined);
  });
}
