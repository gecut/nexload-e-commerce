import type { Payload } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import type { Order } from "../../generated/payload-types";

import { createFixtureCustomer, createFixtureOrder, createFixtureVariant } from "../../test/commerce-fixtures";
import { integrationPayload } from "../../test/integration";

const payload = await integrationPayload();
const context = { skipRevalidate: true, } as const;

async function fixtureOrder(database: Payload, snapshot: { taxSnapshot?: Order["taxSnapshot"] } = {}) {
  const variant = await createFixtureVariant(database, { stockQuantity: 1, });
  const customer = await createFixtureCustomer(database);

  return createFixtureOrder(database, { customer, items: [{ quantity: 1, variant, }], ...snapshot, });
}

function readOrder(database: Payload, id: number) {
  return database.findByID({ collection: "orders", depth: 0, id, overrideAccess: true, });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("an order written without a tax snapshot reads it back as null", async () => {
    const order = await fixtureOrder(payload);

    assert.equal(order.taxSnapshot, null);
    assert.equal((await readOrder(payload, order.id)).taxSnapshot, null);
  });

  test("an order created with a null tax snapshot reads it back as null", async () => {
    const order = await fixtureOrder(payload, { taxSnapshot: null, });

    assert.equal(order.taxSnapshot, null);
    assert.equal((await readOrder(payload, order.id)).taxSnapshot, null);
  });

  test("an order created with a tax snapshot reads it back as written", async () => {
    const order = await fixtureOrder(payload, { taxSnapshot: { pricesIncludeTax: false, rateBasisPoints: 0, }, });

    assert.deepEqual((await readOrder(payload, order.id)).taxSnapshot, { pricesIncludeTax: false, rateBasisPoints: 0, });
  });

  test("a stored tax snapshot reads back as written, and null clears it", async () => {
    const order = await fixtureOrder(payload);

    await payload.update({
      collection: "orders",
      context,
      data: { taxSnapshot: { pricesIncludeTax: true, rateBasisPoints: 1000, }, },
      id: order.id,
      overrideAccess: true,
    });
    assert.deepEqual((await readOrder(payload, order.id)).taxSnapshot, { pricesIncludeTax: true, rateBasisPoints: 1000, });

    await payload.update({
      collection: "orders",
      context,
      data: { taxSnapshot: null, },
      id: order.id,
      overrideAccess: true,
    });
    assert.equal((await readOrder(payload, order.id)).taxSnapshot, null);
  });

  test("an unrelated update keeps a missing tax snapshot null", async () => {
    const order = await fixtureOrder(payload);

    await payload.update({
      collection: "orders",
      context,
      data: { trackingCode: "TRK-1", },
      id: order.id,
      overrideAccess: true,
    });

    const stored = await readOrder(payload, order.id);

    assert.equal(stored.trackingCode, "TRK-1");
    assert.equal(stored.taxSnapshot, null);
  });
}
