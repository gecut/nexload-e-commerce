import type { Payload } from "payload";

import assert from "node:assert/strict";
import test, { after } from "node:test";

import { createLocalReq } from "payload";

import type { ProductVariant } from "@/generated/payload-types";

import { createFixtureStaff, createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const context = { skipRevalidate: true } as const;
  const cleanup: (() => Promise<unknown>)[] = [];
  const { readLowStock } = await import("./_low-stock.service");
  // The test database is shared and may hold many low models of other files.
  const EVERY_ROW = 10_000;

  after(async () => {
    for (const run of cleanup.reverse()) await run();
  });

  async function createModel(input: Parameters<typeof createFixtureVariant>[1]): Promise<ProductVariant> {
    const variant = await createFixtureVariant(database, input);
    const product = typeof variant.product === "number" ? variant.product : variant.product.id;

    cleanup.push(async () => {
      const ofProduct = { product: { equals: product } };
      const filed = await database.find({
        collection: "product-categories", depth: 0, overrideAccess: true, pagination: false, where: ofProduct,
      });

      await database.delete({ collection: "product-variants", context, overrideAccess: true, where: ofProduct });
      await database.delete({ collection: "product-categories", context, overrideAccess: true, where: ofProduct });
      for (const { category } of filed.docs) {
        await database.delete({
          collection: "categories", context, id: typeof category === "number" ? category : category.id, overrideAccess: true,
        });
      }
      await database.delete({ collection: "products", context, id: product, overrideAccess: true });
      await database.delete({
        collection: "outbox-events",
        overrideAccess: true,
        // Other aggregates store their own ids in the same column.
        where: { and: [{ aggregate: { equals: "product" } }, { aggregateId: { equals: String(product) } }] },
      });
    });

    return variant;
  }

  test("an employee sees the active models of published products up to the limit, the lowest first", async () => {
    const staff = await createFixtureStaff(database, "employee");

    cleanup.push(() => database.delete({ collection: "staff", context, id: staff.id, overrideAccess: true }));
    const req = await createLocalReq({ user: { ...staff, collection: "staff" } }, database);
    const { threshold } = await readLowStock(req);

    const atLimit = await createModel({ published: true, stockQuantity: threshold });
    const soldOut = await createModel({ published: true, stockQuantity: 0 });
    const aboveLimit = await createModel({ published: true, stockQuantity: threshold + 1 });
    const ofDraft = await createModel({ stockQuantity: 0 });
    const inactive = await createModel({ published: true, stockQuantity: 0 });

    // A product needs an active model when it is published, so this one is switched off afterwards.
    await database.update({
      collection: "product-variants", context, data: { active: false }, id: inactive.id, overrideAccess: true,
    });

    const own = new Set([atLimit, soldOut, aboveLimit, ofDraft, inactive].map(({ id }) => id));
    const { rows } = await readLowStock(req, EVERY_ROW);

    assert.deepEqual(rows.filter(({ id }) => own.has(id)), [
      { id: soldOut.id, product: "محصول آزمایشی", stock: 0, title: "پیش‌فرض" },
      { id: atLimit.id, product: "محصول آزمایشی", stock: threshold, title: "پیش‌فرض" },
    ]);
    assert.deepEqual(rows.map(({ stock }) => stock), rows.map(({ stock }) => stock).sort((a, b) => a - b));
    assert.equal((await readLowStock(req, 1)).rows.length, 1);
  });
}
