import type { CollectionBeforeChangeHook } from "payload";

import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import test from "node:test";

import { createFixtureCustomer } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const context = { skipRevalidate: true };

const uniquePhone = (): string => `+9893${String(randomInt(0, 100_000_000)).padStart(8, "0")}`;

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a save of the name that read the customer before a phone and password change does not undo it", async () => {
    const customer = await createFixtureCustomer(payload);
    const changed = { passwordHash: "hash-after-the-change", phone: uniquePhone() };
    const hooks = payload.collections.customers.config.hooks.beforeChange;
    let done = false;
    // Payload has read the customer when this hook runs, so the save works from a stale copy.
    const changeMeanwhile: CollectionBeforeChangeHook = async ({ data }) => {
      if (!done) {
        done = true;
        await payload.update({ collection: "customers", context, data: changed, id: customer.id, overrideAccess: true });
      }

      return data;
    };

    hooks.unshift(changeMeanwhile);
    try {
      await payload.update({
        collection: "customers", context, data: { firstName: "نام تازه" }, id: customer.id, overrideAccess: true,
      });
    } finally {
      hooks.splice(hooks.indexOf(changeMeanwhile), 1);
    }
    const { firstName, passwordHash, phone } = await payload.findByID({
      collection: "customers", depth: 0, id: customer.id, overrideAccess: true,
    });

    assert.deepEqual({ firstName, passwordHash, phone }, { ...changed, firstName: "نام تازه" });
  });

  test("a customer still needs a valid phone", async () => {
    const customer = await createFixtureCustomer(payload);

    for (const phone of ["12345", null]) {
      await assert.rejects(payload.update({
        collection: "customers", context, data: { phone: phone as string }, id: customer.id, overrideAccess: true,
      }));
    }
    await assert.rejects(payload.create({
      collection: "customers", context, data: { sessionVersion: 1 } as never, overrideAccess: true,
    }));
  });
}
