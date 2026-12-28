import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { createFixtureCustomer, createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";
import { restAsStaff } from "../../../test/rest";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("nobody writes a code over REST: a known code cannot be moved to the phone of a customer", async () => {
    const customer = await createFixtureCustomer(payload);
    const data = {
      attempts: 5,
      codeHash: "hash-of-a-known-code",
      expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
      phone: "+989120000000",
      purpose: "login",
      token: randomUUID(),
    } as const;
    const challenge = await payload.create({ collection: "auth-challenges", data, overrideAccess: true, });
    const stored = () => payload.findByID({
      collection: "auth-challenges", depth: 0, id: challenge.id, overrideAccess: true,
    });
    const before = await stored();

    for (const role of ["employee", "admin"] as const) {
      const rest = await restAsStaff(payload, role);

      assert.equal((await rest("PATCH", `auth-challenges/${challenge.id}`, { attempts: 0, phone: customer.phone, })).status, 403);
      assert.equal((await rest("POST", "auth-challenges", { ...data, phone: customer.phone, token: randomUUID(), })).status, 403);
    }
    assert.deepEqual(await stored(), before);
  });

  test("the records of the shop's operations are closed to staff over REST", async () => {
    const [customer, variant] = [await createFixtureCustomer(payload), await createFixtureVariant(payload, { stockQuantity: 0, })];
    const alert = await payload.create({
      collection: "stock-alerts",
      data: { customer: customer.id, requestedAt: new Date().toISOString(), status: "waiting", variant: variant.id, },
      overrideAccess: true,
    });

    for (const role of ["employee", "admin"] as const) {
      const rest = await restAsStaff(payload, role);

      assert.equal((await rest("PATCH", `stock-alerts/${alert.id}`, { status: "notified", })).status, 403);
      assert.equal((await rest("POST", "stock-alerts", { customer: customer.id, status: "waiting", variant: variant.id, })).status, 403);
      // The access is refused before the row is looked for, so no request to return an order is needed here.
      assert.equal((await rest("PATCH", "order-returns/1", { status: "closed", })).status, 403);
      assert.equal((await rest("POST", "order-returns", { customer: customer.id, status: "approved", })).status, 403);
    }
  });
}
