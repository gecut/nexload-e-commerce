import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import {
  createFixtureCustomer,
  createFixtureCustomOrder,
  createFixtureCustomOrderPayment,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;
const DEPOSIT = 400_000;

async function serviceReq(database: Payload): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

/** An `awaiting-deposit` custom order whose deposit attempt is in the gateway verification. */
async function verifyingDeposit(database: Payload) {
  const customer = await createFixtureCustomer(database);
  const customOrder = await createFixtureCustomOrder(database, { customer, depositAmount: DEPOSIT, orderTotal: 1_000_000, });
  const authority = `fixture-${randomUUID()}`;
  const { payment, } = await createFixtureCustomOrderPayment(database, {
    attempt: { authority, status: "verifying", verifyingUntil: new Date(Date.now() + 5 * 60_000).toISOString(), },
    customOrder,
    purpose: "deposit",
  });

  return { authority, customOrder, payment, };
}

async function outboxTypes(database: Payload, customOrderId: number): Promise<string[]> {
  const outbox = await database.find({
    collection: "outbox-events",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    where: { and: [{ aggregate: { equals: "custom-order", }, }, { aggregateId: { equals: String(customOrderId), }, }], },
  });

  return outbox.docs.map(({ type, }) => type);
}

async function eventTypes(database: Payload, customOrderId: number): Promise<string[]> {
  const events = await database.find({
    collection: "custom-order-events",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    sort: ["createdAt", "id"],
    where: { customOrder: { equals: customOrderId, }, },
  });

  return events.docs.map(({ type, }) => type);
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("deposit verification moves to deposit-paid and writes outbox", async () => {
    const { paymentHandlers } = await import("@/modules/payments");
    const { authority, customOrder, payment, } = await verifyingDeposit(payload);

    const result = await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerData: { success: true, }, providerReference: authority, verifiedAmount: DEPOSIT, },
      operation,
      req: await serviceReq(payload),
    });
    const stored = await payload.findByID({ collection: "custom-orders", depth: 0, id: customOrder.id, overrideAccess: true, });
    const storedPayment = await payload.findByID({ collection: "payments", depth: 0, id: payment.id, overrideAccess: true, });

    assert.equal(result.status, "succeeded");
    assert.deepEqual(result.target, { customOrderId: customOrder.id, purpose: "deposit", targetType: "custom-order", });
    assert.equal(stored.status, "deposit-paid");
    assert.deepEqual(
      { paidAmount: storedPayment.paidAmount, status: storedPayment.status, },
      { paidAmount: DEPOSIT, status: "paid", },
    );
    assert.deepEqual(await eventTypes(payload, customOrder.id), ["deposit-paid"]);
    assert.deepEqual(await outboxTypes(payload, customOrder.id), ["custom-order.deposit-paid"]);
  });

  test("second verification is a no-op", async () => {
    const { paymentHandlers } = await import("@/modules/payments");
    const { authority, customOrder, payment, } = await verifyingDeposit(payload);
    const input = { provider: "fixture", providerData: { success: true, }, providerReference: authority, verifiedAmount: DEPOSIT, };

    const first = await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input,
      operation,
      req: await serviceReq(payload),
    });
    const second = await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input,
      operation,
      req: await serviceReq(payload),
    });
    const storedPayment = await payload.findByID({ collection: "payments", depth: 0, id: payment.id, overrideAccess: true, });

    assert.deepEqual(second, first);
    assert.equal(storedPayment.paidAmount, DEPOSIT);
    assert.deepEqual(await eventTypes(payload, customOrder.id), ["deposit-paid"]);
    assert.deepEqual(await outboxTypes(payload, customOrder.id), ["custom-order.deposit-paid"]);
  });
}
