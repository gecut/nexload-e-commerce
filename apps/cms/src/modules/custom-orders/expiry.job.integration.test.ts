import type { Payload } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { createLocalReq } from "payload";

import {
  createFixtureCustomer,
  createFixtureCustomOrder,
  createFixtureCustomOrderPayment,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const FIXTURE_CONTEXT = { skipRevalidate: true, } as const;

function jobReq(database: Payload) {
  return createLocalReq({ context: { skipRevalidate: true, }, }, database);
}

function storedStatus(database: Payload, id: number) {
  return database.findByID({ collection: "custom-orders", depth: 0, id, overrideAccess: true, })
    .then(({ status, }) => status);
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("expiry skips verifying attempt", async () => {
    const { expireCustomOrder } = await import("./expiry.job");
    const customer = await createFixtureCustomer(payload);
    const customOrder = await createFixtureCustomOrder(payload, {
      customer,
      depositDeadline: new Date(Date.now() - 60_000).toISOString(),
    });
    const { attempt, } = await createFixtureCustomOrderPayment(payload, {
      attempt: { authority: `fixture-${customOrder.id}`, status: "verifying", verifyingUntil: new Date(Date.now() + 60_000).toISOString(), },
      customOrder,
      purpose: "deposit",
    });

    assert.equal(await expireCustomOrder(await jobReq(payload), customOrder.id), false);
    assert.equal(await storedStatus(payload, customOrder.id), "awaiting-deposit");

    // Once the verification ends without a capture, the next run expires the custom order.
    await payload.update({
      collection: "legacy-payment-attempts",
      context: FIXTURE_CONTEXT,
      data: { status: "failed", },
      id: attempt?.id ?? 0,
      overrideAccess: true,
    });
    assert.equal(await expireCustomOrder(await jobReq(payload), customOrder.id), true);
    assert.equal(await storedStatus(payload, customOrder.id), "expired");
  });

  test("expiry closes the open attempts of an expired custom order", async () => {
    const { expireCustomOrder } = await import("./expiry.job");
    const customer = await createFixtureCustomer(payload);
    const customOrder = await createFixtureCustomOrder(payload, {
      customer,
      depositDeadline: new Date(Date.now() - 60_000).toISOString(),
    });
    const { attempt, } = await createFixtureCustomOrderPayment(payload, {
      attempt: { status: "redirected", },
      customOrder,
      purpose: "deposit",
    });

    assert.equal(await expireCustomOrder(await jobReq(payload), customOrder.id), true);
    const stored = await payload.findByID({ collection: "legacy-payment-attempts", depth: 0, id: attempt?.id ?? 0, overrideAccess: true, });

    assert.equal(stored.status, "cancelled");
    assert.equal(await storedStatus(payload, customOrder.id), "expired");
  });
}
