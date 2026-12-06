import type { CollectionBeforeChangeHook, Payload } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { createLocalReq } from "payload";

import { createFixtureCustomer } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

async function currentSessionVersion(database: Payload, customerId: number): Promise<number> {
  const customer = await database.findByID({ collection: "customers", depth: 0, id: customerId, overrideAccess: true, });

  return customer.sessionVersion;
}

/**
 * Runs `update` while a concurrent bump commits after Payload read `originalDoc`,
 * so the update works from a stale copy of the customer.
 */
async function updateWithConcurrentBump(
  database: Payload,
  customerId: number,
  update: () => Promise<unknown>,
): Promise<void> {
  const { bumpSessionVersion } = await import("./session-version.service");
  const hooks = database.collections.customers.config.hooks.beforeChange;
  let bumped = false;
  const concurrentBump: CollectionBeforeChangeHook = async ({ data, }) => {
    if (!bumped) {
      bumped = true;
      await bumpSessionVersion(await createLocalReq({ context: { skipRevalidate: true, }, }, database), customerId);
    }

    return data;
  };

  hooks.unshift(concurrentBump);

  try {
    await update();
  } finally {
    hooks.splice(hooks.indexOf(concurrentBump), 1);
  }

  assert.equal(bumped, true);
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a name-only update from a stale customer does not lower the session version", async () => {
    const customer = await createFixtureCustomer(payload);

    await updateWithConcurrentBump(payload, customer.id, () => payload.update({
      collection: "customers",
      context: { skipRevalidate: true, },
      data: { firstName: "نام تازه", },
      id: customer.id,
      overrideAccess: true,
    }));

    assert.equal(await currentSessionVersion(payload, customer.id), 2);
  });

  test("a submitted session version is ignored on update", async () => {
    const customer = await createFixtureCustomer(payload);
    const updated = await payload.update({
      collection: "customers",
      context: { skipRevalidate: true, },
      data: { firstName: "نام دیگر", sessionVersion: 1, },
      id: customer.id,
      overrideAccess: true,
    });

    assert.equal(updated.sessionVersion, 1);

    await updateWithConcurrentBump(payload, customer.id, () => payload.update({
      collection: "customers",
      context: { skipRevalidate: true, },
      data: { sessionVersion: 1, },
      id: customer.id,
      overrideAccess: true,
    }));

    assert.equal(await currentSessionVersion(payload, customer.id), 2);
  });

  test("leaving active increments the stored session version, not the stale copy", async () => {
    const customer = await createFixtureCustomer(payload);
    let updated: { sessionVersion: number } | undefined;

    await updateWithConcurrentBump(payload, customer.id, async () => {
      updated = await payload.update({
        collection: "customers",
        context: { skipRevalidate: true, },
        data: { status: "disabled", },
        id: customer.id,
        overrideAccess: true,
      });
    });

    assert.equal(await currentSessionVersion(payload, customer.id), 3);
    assert.equal(updated?.sessionVersion, 3);
  });

  test("a status change that keeps the customer inactive leaves the session version", async () => {
    const customer = await createFixtureCustomer(payload);

    await payload.update({
      collection: "customers",
      context: { skipRevalidate: true, },
      data: { status: "disabled", },
      id: customer.id,
      overrideAccess: true,
    });
    await payload.update({
      collection: "customers",
      context: { skipRevalidate: true, },
      data: { status: "locked", },
      id: customer.id,
      overrideAccess: true,
    });

    assert.equal(await currentSessionVersion(payload, customer.id), 2);
  });
}
