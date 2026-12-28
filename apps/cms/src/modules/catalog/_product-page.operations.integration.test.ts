import type { Payload } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { cmsOperations } from "@repo/contracts/cms";
import { createLocalReq } from "payload";

import { createFixtureVariant, fixtureOperationErrors } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const context = { skipRevalidate: true, };
const START = new Date("2026-12-27T12:00:00.000Z");
const END = new Date("2026-12-27T14:00:00.000Z");
const HOUR_MS = 60 * 60_000;

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { relationId } = await import("@/shared/lib");
  const { productPageAt } = await import("./_product-page.operations");

  /** The page as an anonymous visitor gets it, checked against the contract. */
  async function page(slug: string, now: Date) {
    const result = await productPageAt({
      errors: fixtureOperationErrors,
      input: { slug, },
      operation: undefined as never,
      req: await createLocalReq({ context, }, database),
    }, now);

    return cmsOperations.catalog.getProductPage.output.parse(result);
  }

  async function saleProduct(published = true) {
    const brand = await database.create({
      collection: "brands",
      context,
      data: { slug: `brand-${randomUUID()}`, slugLock: false, title: "برند آزمایشی", },
      overrideAccess: true,
    });
    const variant = await createFixtureVariant(database, {
      product: { brand: brand.id, },
      published,
      stockQuantity: 1,
      variant: {
        price: 100_000,
        pricingTiers: [{ discountBasisPoints: 1_000, minimumQuantity: 5, }],
        saleFrom: START.toISOString(),
        salePrice: 80_000,
        saleUntil: END.toISOString(),
      },
    });
    const product = await database.findByID({
      collection: "products",
      depth: 0,
      id: relationId(variant.product),
      overrideAccess: true,
    });

    return { brand, product, variant, };
  }

  test("a visitor learns a sale one hour before its start and until its end", async () => {
    const { product, } = await saleProduct();
    const sale = { endsAt: END.toISOString(), price: 80_000, startsAt: START.toISOString(), };

    for (const [now, shown, price] of [
      [new Date(START.getTime() - HOUR_MS - 1), null, 100_000],
      [new Date(START.getTime() - HOUR_MS), sale, 100_000],
      [START, sale, 80_000],
      [new Date(END.getTime() - 1), sale, 80_000],
      [END, null, 100_000]
    ] as const) {
      const result = await page(product.slug, now);

      assert.deepEqual(result.variants.map((variant) => variant.sale), [shown], now.toISOString());
      assert.equal(result.prices.minimumPrice, price);
      assert.equal(result.asOf, now.toISOString());
      // The step price comes from the normal price, with or without a sale.
      assert.deepEqual(result.variants[0]?.pricingTiers.map((tier) => tier.unitPrice), [90_000]);
    }
  });

  test("the page names the brand and carries the texts for Google, null when staff wrote none", async () => {
    const { brand, product, } = await saleProduct();
    const empty = await page(product.slug, START);

    assert.deepEqual(empty.brand, { id: brand.id, logo: null, slug: brand.slug, title: brand.title, });
    assert.deepEqual([empty.seoTitle, empty.seoDescription], [null, null]);
    await database.update({
      collection: "products",
      context,
      data: { seoDescription: "توضیح", seoTitle: "عنوان", },
      id: product.id,
      overrideAccess: true,
    });
    const filled = await page(product.slug, START);

    assert.deepEqual([filled.seoTitle, filled.seoDescription], ["عنوان", "توضیح"]);
  });

  test("a visitor gets neither a draft product nor a variant that is switched off", async () => {
    const draft = await saleProduct(false);
    const { product, variant, } = await saleProduct();

    await assert.rejects(page(draft.product.slug, START), { code: "NOT_FOUND", });
    await database.create({
      collection: "product-variants",
      context,
      data: { active: false, price: 1, product: product.id, sku: `OFF-${randomUUID()}`, stockQuantity: 1, title: "خاموش", },
      overrideAccess: true,
    });
    assert.deepEqual((await page(product.slug, START)).variants.map(({ id }) => id), [variant.id]);
  });
}
