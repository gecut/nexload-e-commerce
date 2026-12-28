import type { Payload } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { commitTransaction, killTransaction } from "payload";

import { createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";
import { isVariantFree, openTransaction, untilLockWait } from "../../../test/lock-fixtures";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const context = { skipRevalidate: true } as const;
  const { relationId } = await import("@/shared/lib");
  const { adjustStock } = await import("./stock.service");

  /** Two models of one product. The list of the panel shows them by `sku`, so the higher id comes first there. */
  async function twoModels() {
    const low = await createFixtureVariant(database, { stockQuantity: 1 });
    const high = await database.create({
      collection: "product-variants",
      context,
      data: { price: 5, product: relationId(low.product), sku: `A-${low.sku}`, stockQuantity: 1, title: "دوم" },
      overrideAccess: true,
    });

    return { high: high.id, low: low.id, where: { id: { in: [low.id, high.id] } } };
  }

  type Models = Awaited<ReturnType<typeof twoModels>>;

  const several = {
    delete: async ({ where }: Models) => database.delete({
      collection: "product-variants", context, overrideAccess: true, where,
    }),
    edit: async ({ where }: Models) => database.update({
      collection: "product-variants", context, data: { price: 7 }, overrideAccess: true, where,
    }),
  };

  for (const [name, change] of Object.entries(several)) {
    test(`the ${name} of several models at once takes them in id order`, async () => {
      const models = await twoModels();
      const holder = await openTransaction(database);

      try {
        await adjustStock(holder, {
          actor: { id: null, type: "system" }, delta: 1, reason: "order-cancelled", variantId: models.low,
        });
        const changed = change(models);

        await untilLockWait(database, "product_variants");
        const isHighFree = await isVariantFree(database, models.high);

        await commitTransaction(holder);
        const { docs, errors } = await changed;

        assert.deepEqual({ changed: docs.length, errors, isHighFree }, { changed: 2, errors: [], isHighFree: true });
      } finally {
        await killTransaction(holder);
      }
    });
  }
}
