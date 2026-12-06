import assert from "node:assert/strict";
import test from "node:test";

import { fieldSchemasToFormState } from "@payloadcms/ui/forms/fieldSchemasToFormState";
import { createLocalReq, type Payload } from "payload";

import type { Order } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixtureStaff,
  createFixtureVariant
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";
import { readTaxSnapshot } from "./order-tax-snapshot";

const payload = await integrationPayload();
const context = { skipRevalidate: true, } as const;
// Payload stores a group as flat columns, so an order without a snapshot reads as this empty group.
const emptySnapshot = { pricesIncludeTax: false, rateBasisPoints: null, };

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
  test("an order written without a tax snapshot reads back the empty group, which is no snapshot", async () => {
    const order = await fixtureOrder(payload);
    const stored = await readOrder(payload, order.id);

    assert.deepEqual(stored.taxSnapshot, emptySnapshot);
    assert.equal(readTaxSnapshot(stored.taxSnapshot), null);
  });

  test("an order created with a null tax snapshot reads back the empty group, which is no snapshot", async () => {
    const order = await fixtureOrder(payload, { taxSnapshot: null, });
    const stored = await readOrder(payload, order.id);

    assert.deepEqual(stored.taxSnapshot, emptySnapshot);
    assert.equal(readTaxSnapshot(stored.taxSnapshot), null);
  });

  test("the admin edit form builds its state for an order without a tax snapshot", async () => {
    const staff = await createFixtureStaff(payload, "admin");
    const order = await readOrder(payload, (await fixtureOrder(payload)).id);
    const req = await createLocalReq({ user: { ...staff, collection: "staff", }, }, payload);
    const state = await fieldSchemasToFormState({
      id: order.id,
      collectionSlug: "orders",
      data: order,
      fields: payload.collections.orders.config.fields,
      fieldSchemaMap: undefined,
      operation: "update",
      permissions: true,
      preferences: { fields: {}, },
      renderAllFields: false,
      req,
      schemaPath: "orders",
      skipValidation: true,
    });

    // The form is filled, and the empty snapshot group is hidden by its condition.
    assert.equal(state.status?.value, order.status);
    assert.equal(state.taxSnapshot?.passesCondition, false);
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
    assert.deepEqual((await readOrder(payload, order.id)).taxSnapshot, emptySnapshot);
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
    assert.deepEqual(stored.taxSnapshot, emptySnapshot);
  });
}
