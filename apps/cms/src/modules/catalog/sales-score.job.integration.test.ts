import type { Payload } from "payload";

import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import { createTestRevalidator } from "@nexload-sdk/payload-revalidate/testing";

import type { Order } from "../../generated/payload-types";

import { createFixtureCustomer, createFixtureOrder, createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const DAY_MS = 86_400_000;

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { relationId, startOfTehranDay } = await import("@/shared/lib");
  const { refreshSalesScores } = await import("./sales-score.job");

  // A day far ahead that no other run uses: the test database is shared.
  const now = new Date(Date.UTC(2100, 0, 1, 21) + randomInt(0, 580_000) * DAY_MS);
  const today = startOfTehranDay(now);
  const oldestDay = new Date(today.getTime() - 29 * DAY_MS);

  async function run(time: Date) {
    const { calls, revalidator } = createTestRevalidator();
    const output = await refreshSalesScores(await createLocalReq({}, database), time, revalidator);

    await revalidator.flush();

    return { sends: calls.map(({ tags }) => tags), synced: output.synced };
  }

  async function syncRows(productId: number): Promise<number> {
    return (await database.count({
      collection: "outbox-events",
      overrideAccess: true,
      where: { aggregateId: { equals: String(productId), }, type: { equals: "search.product.sync", }, },
    })).totalDocs;
  }

  test("a product gets the units it sold in 30 days, a second run changes nothing, and old sales are forgotten", async () => {
    await run(now);
    const customer = await createFixtureCustomer(database);
    const variant = await createFixtureVariant(database, { stockQuantity: 1, });
    const unsold = await createFixtureVariant(database, { stockQuantity: 1, });
    const product = relationId(variant.product);
    const sell = (quantity: number, status: Order["status"], createdAt: Date) => (
      createFixtureOrder(database, { createdAt, customer, items: [{ quantity, variant, }], status, })
    );
    const score = async (id: number) => (
      (await database.findByID({ collection: "products", depth: 0, id, overrideAccess: true, })).salesScore
    );
    const before = await database.findByID({ collection: "products", depth: 0, id: product, overrideAccess: true, });
    const rows = await syncRows(product);

    await sell(3, "paid", today);
    await sell(2, "delivered", oldestDay);
    await sell(1, "shipped", today);
    await sell(1, "processing", today);
    await sell(50, "pending-payment", today);
    await sell(50, "cancelled", today);
    await sell(50, "paid", new Date(oldestDay.getTime() - 1_000));

    assert.deepEqual(await run(now), { sends: [["product-sales"]], synced: 1, });
    assert.deepEqual([await score(product), await score(relationId(unsold.product))], [7, 0]);
    assert.equal(await syncRows(product), rows + 1);
    assert.deepEqual(await run(now), { sends: [], synced: 0, });
    assert.equal(await syncRows(product), rows + 1);

    const after = await database.findByID({ collection: "products", depth: 0, id: product, overrideAccess: true, });

    assert.equal(after.updatedAt, before.updatedAt);
    assert.deepEqual(await run(new Date(now.getTime() + 40 * DAY_MS)), { sends: [["product-sales"]], synced: 1, });
    assert.equal(await score(product), 0);
  });
}
