import type { Payload } from "payload";

import assert from "node:assert/strict";
import test, { after } from "node:test";

import { createFixtureCustomer, createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const cleanup: (() => Promise<unknown>)[] = [];
  const { readWaitingCounts } = await import("./_waiting-count.service");

  after(async () => {
    for (const run of cleanup) await run();
  });

  /** A sold-out model with one alert in each of the given states. */
  async function modelWith(statuses: readonly ("cancelled" | "notified" | "waiting")[]): Promise<number> {
    const { id } = await createFixtureVariant(database, { stockQuantity: 0 });

    // The alerts go with their model.
    cleanup.push(() => database.delete({
      collection: "product-variants", context: { skipRevalidate: true }, id, overrideAccess: true,
    }));
    for (const status of statuses) {
      const customer = await createFixtureCustomer(database);

      await database.create({
        collection: "stock-alerts",
        data: { customer: customer.id, requestedAt: new Date().toISOString(), status, variant: id },
        overrideAccess: true,
      });
    }

    return id;
  }

  test("one read counts the customers who still wait, model by model", async () => {
    const two = await modelWith(["waiting", "notified", "waiting", "cancelled"]);
    const one = await modelWith(["waiting"]);
    const none = await modelWith(["notified"]);
    const counts = await readWaitingCounts(database);

    assert.deepEqual([two, one, none].map((id) => counts.get(id)), [2, 1, undefined]);
  });
}
