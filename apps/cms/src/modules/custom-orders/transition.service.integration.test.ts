import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { createLocalReq } from "payload";

import {
  createFixtureCustomer,
  createFixtureCustomOrder,
  createFixtureSdkAttempt,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const DEPOSIT = 400_000;

/** A request as the SDK event dispatcher builds it: fresh, no user, no transaction. */
function eventReq(database: Payload): Promise<PayloadRequest> {
  return createLocalReq({ context: { skipRevalidate: true, }, }, database);
}

/**
 * An `awaiting-deposit` custom order whose deposit attempt the SDK has captured: the attempt is verifying and the
 * invoice is already `paid`, as the SDK leaves them before it dispatches `onInvoicePaid`.
 */
async function capturedDeposit(database: Payload) {
  const { ensureTargetInvoice } = await import("@/shared/lib");
  const customer = await createFixtureCustomer(database);
  const customOrder = await createFixtureCustomOrder(database, { customer, depositAmount: DEPOSIT, orderTotal: 1_000_000, });
  const target = { customOrderId: customOrder.id, purpose: "deposit", targetType: "custom-order", } as const;
  const attempt = await createFixtureSdkAttempt(database, { status: "verifying", target, });
  const { invoiceId, paymentId, } = await ensureTargetInvoice(await eventReq(database), target);

  await database.update({ collection: "payment-invoices", data: { status: "paid", }, id: Number(invoiceId), overrideAccess: true, });

  const event = {
    invoiceId,
    name: "onInvoicePaid",
    payload: { amount: { amount: DEPOSIT, unit: "IRT", }, attemptId: String(attempt.id), methodType: "zibal", },
  } as const;

  return { customOrder, event, paymentId, };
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
  test("a paid deposit moves to deposit-paid and writes outbox", async () => {
    const { paymentEventHandlers } = await import("@/modules/payments");
    const { customOrder, event, paymentId, } = await capturedDeposit(payload);

    await paymentEventHandlers.onInvoicePaid(event, await eventReq(payload));
    const stored = await payload.findByID({ collection: "custom-orders", depth: 0, id: customOrder.id, overrideAccess: true, });
    const storedPayment = await payload.findByID({ collection: "payments", depth: 0, id: paymentId, overrideAccess: true, });

    assert.equal(stored.status, "deposit-paid");
    assert.deepEqual(
      { paidAmount: storedPayment.paidAmount, status: storedPayment.status, },
      { paidAmount: DEPOSIT, status: "paid", },
    );
    assert.deepEqual(await eventTypes(payload, customOrder.id), ["deposit-paid"]);
    assert.deepEqual(await outboxTypes(payload, customOrder.id), ["custom-order.deposit-paid"]);
  });

  test("a second delivery of the same paid deposit is a no-op", async () => {
    const { paymentEventHandlers } = await import("@/modules/payments");
    const { customOrder, event, paymentId, } = await capturedDeposit(payload);

    await paymentEventHandlers.onInvoicePaid(event, await eventReq(payload));
    await paymentEventHandlers.onInvoicePaid(event, await eventReq(payload));
    const storedPayment = await payload.findByID({ collection: "payments", depth: 0, id: paymentId, overrideAccess: true, });

    assert.equal(storedPayment.paidAmount, DEPOSIT);
    assert.deepEqual(await eventTypes(payload, customOrder.id), ["deposit-paid"]);
    assert.deepEqual(await outboxTypes(payload, customOrder.id), ["custom-order.deposit-paid"]);
  });
}
