import type { Payload } from "payload";

import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";

import { createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";
import { storefrontMessages } from "../../../test/storefront-fixtures";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { revalidator } = await import("./revalidation.adapter");
  const { relationId } = await import("@/shared/lib");

  /** Gives the tags that leave the CMS because of a write, with the documents as the database gives them back. */
  async function listener(t: TestContext) {
    const messages = await storefrontMessages(t);

    return async (write: () => Promise<unknown>) => {
      await write();
      await revalidator.flush();

      return messages.splice(0);
    };
  }

  async function publishedVariant() {
    const variant = await createFixtureVariant(database, {
      published: true,
      stockQuantity: 5,
      variant: {
        pricingTiers: [{ discountBasisPoints: 500, minimumQuantity: 2, }],
        saleFrom: "2100-01-01T00:00:00.000Z",
        salePrice: 1,
        saleUntil: "2100-01-02T00:00:00.000Z",
      },
    });
    const id = relationId(variant.product);
    const { slug } = await database.findByID({ collection: "products", depth: 0, id, overrideAccess: true, });

    return { id, page: [`product-id:${id}`, `product-card:${id}`], slug: `product:${slug}`, variant: variant.id, };
  }

  const updateProduct = async (id: number, data: { status?: "draft"; title?: string }) => (
    database.update({ collection: "products", data, id, overrideAccess: true, })
  );
  const updateVariant = async (id: number, data: { active?: boolean; price?: number; stockQuantity?: number; title?: string }) => (
    database.update({ collection: "product-variants", data, id, overrideAccess: true, })
  );

  test("the new name of a product leaves the lists alone, and its withdrawal does not", async (t) => {
    const { id, page, slug } = await publishedVariant();
    const tagsOf = await listener(t);

    assert.deepEqual(await tagsOf(() => updateProduct(id, { title: "نام تازه", })), [[...page, slug]]);
    assert.deepEqual(
      await tagsOf(() => updateProduct(id, { status: "draft", })),
      [[...page, slug, "products", "product-prices", "product-stock"]],
    );
    assert.deepEqual(await tagsOf(() => updateProduct(id, { title: "پنهان", })), []);
  });

  test("each change of a variant clears only the lists that it can move", async (t) => {
    const { page, variant } = await publishedVariant();
    const tagsOf = await listener(t);

    assert.deepEqual(await tagsOf(() => updateVariant(variant, { title: "سبز", })), [page]);
    assert.deepEqual(await tagsOf(() => updateVariant(variant, { stockQuantity: 3, })), [page]);
    assert.deepEqual(await tagsOf(() => updateVariant(variant, { stockQuantity: 0, })), [[...page, "product-stock"]]);
    assert.deepEqual(await tagsOf(() => updateVariant(variant, { price: 90_000, })), [[...page, "product-prices"]]);
    assert.deepEqual(
      await tagsOf(() => updateVariant(variant, { active: false, })),
      [[...page, "product-prices", "product-stock"]],
    );
  });
}
