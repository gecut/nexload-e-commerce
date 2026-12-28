import type { Payload } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { createLocalReq } from "payload";

import type { ProductVariant } from "@/generated/payload-types";

import { createFixtureCustomer, createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { readAwaitedVariants } = await import("./_awaited-variants.service");
  const req = await createLocalReq({}, database);
  const context = { skipRevalidate: true };

  async function wait(variant: ProductVariant, status: "cancelled" | "notified" | "waiting", times: number): Promise<void> {
    for (let index = 0; index < times; index += 1) {
      const customer = await createFixtureCustomer(database);

      await database.create({
        collection: "stock-alerts",
        data: { customer: customer.id, requestedAt: new Date().toISOString(), status, variant: variant.id },
        overrideAccess: true,
      });
    }
  }

  test("the sold-out models with the most waiting customers come first; a model in stock is not shown", async () => {
    const [popular, rare, back, quiet] = [
      await createFixtureVariant(database, { stockQuantity: 0 }),
      await createFixtureVariant(database, { stockQuantity: 0 }),
      await createFixtureVariant(database, { stockQuantity: 1 }),
      await createFixtureVariant(database, { stockQuantity: 0 }),
    ];

    await wait(popular, "waiting", 2);
    await wait(rare, "waiting", 1);
    await wait(rare, "cancelled", 2);
    await wait(back, "waiting", 3);
    await wait(quiet, "notified", 3);

    // The test database is shared, so only the models of this test count.
    const mine = new Set([popular, rare, back, quiet].map(({ id }) => id));
    const shown = async () => (await readAwaitedVariants(req, 10_000)).filter(({ id }) => mine.has(id));

    assert.deepEqual(await shown(), [
      { id: popular.id, product: "محصول آزمایشی", title: "پیش‌فرض", waiting: 2 },
      { id: rare.id, product: "محصول آزمایشی", title: "پیش‌فرض", waiting: 1 },
    ]);
    assert.equal((await readAwaitedVariants(req, 1)).length, 1);

    await database.update({ collection: "product-variants", context, data: { stockQuantity: 0 }, id: back.id, overrideAccess: true });
    assert.deepEqual((await shown()).map(({ id }) => id), [back.id, popular.id, rare.id]);
  });
}
