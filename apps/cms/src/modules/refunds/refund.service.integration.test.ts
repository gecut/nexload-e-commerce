import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { sql } from "@payloadcms/db-postgres";
import { cmsOperations } from "@repo/contracts/cms";
import { commitTransaction, createLocalReq, initTransaction, killTransaction } from "payload";
import { z } from "zod";

import type { Payment } from "../../generated/payload-types";
import type { RefundCause } from "./opening.service";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixturePaidPayment,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
  fixtureStaffUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const PAID_AMOUNT = 500_000;
const SHEBA = "IR580540105180021273113007";

const operation = undefined as never;

async function localReq(database: Payload, user?: unknown): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.user = (user ?? null) as PayloadRequest["user"];

  return req;
}

async function paidPayment(database: Payload): Promise<Payment> {
  const variant = await createFixtureVariant(database, { stockQuantity: 3, });
  const customer = await createFixtureCustomer(database);
  const order = await createFixtureOrder(database, {
    customer,
    finalAmount: PAID_AMOUNT,
    items: [{ quantity: 1, variant, }],
    status: "paid",
  });

  return createFixturePaidPayment(database, { order, paidAmount: PAID_AMOUNT, });
}

async function customerReq(database: Payload, customerId: number): Promise<PayloadRequest> {
  const req = await localReq(database, fixtureServiceUser());

  req.headers = await customerAssertionHeaders(customerId);

  return req;
}

async function customerIdOf(database: Payload, payment: Payment): Promise<number> {
  const order = await database.findByID({ collection: "orders", depth: 0, id: orderIdOf(payment), overrideAccess: true, });

  return typeof order.customer === "number" ? order.customer : order.customer.id;
}

function orderIdOf(payment: Payment): number {
  if (!payment.order) throw new Error("The fixture payment has no order.");

  return typeof payment.order === "number" ? payment.order : payment.order.id;
}

/** `openRefund` runs in its caller's transaction; this test caller owns one per call. */
async function openInTransaction(database: Payload, payment: Payment, amount: number, cause: RefundCause = "order-cancelled") {
  const { openRefund } = await import("./opening.service");
  const { SYSTEM_REFUND_ACTOR } = await import("./refund.service");
  const req = await localReq(database);
  const started = await initTransaction(req);

  try {
    const result = await openRefund(req, {
      actor: SYSTEM_REFUND_ACTOR,
      amount,
      cause,
      orderId: orderIdOf(payment),
      paymentId: payment.id,
      reasonText: "لغو سفارش",
    });

    if (started) await commitTransaction(req);

    return result;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

function storedRefund(database: Payload, id: number) {
  return database.findByID({ collection: "payment-refunds", depth: 0, id, overrideAccess: true, });
}

function storedPayment(database: Payload, id: number) {
  return database.findByID({ collection: "payments", depth: 0, id, overrideAccess: true, });
}

/** Writes a destination column as an admin edit could leave it, bypassing the canonical-form validation. */
async function storeRawDestination(database: Payload, refundId: number, destination: { cardNumber: string | null; sheba: string | null }) {
  const drizzle = (database.db as unknown as { drizzle: { execute(query: unknown): Promise<unknown> } }).drizzle;

  await drizzle.execute(sql`
    UPDATE payment_refunds
    SET destination_sheba = ${destination.sheba}, destination_card_number = ${destination.cardNumber}
    WHERE id = ${refundId}
  `);
}

function hasStatus(status: number) {
  return (error: unknown) => typeof error === "object" && error !== null && "status" in error && error.status === status;
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a refund of the full paid amount leaves nothing to refund", async () => {
    const payment = await paidPayment(payload);
    const { refundId } = await openInTransaction(payload, payment, PAID_AMOUNT);
    const refund = await storedRefund(payload, refundId);
    const outbox = await payload.find({
      collection: "outbox-events",
      depth: 0,
      overrideAccess: true,
      where: { type: { equals: "refund.opened", }, aggregateId: { equals: String(refundId), }, },
    });
    const events = await payload.find({
      collection: "order-events",
      depth: 0,
      overrideAccess: true,
      where: { order: { equals: orderIdOf(payment), }, type: { equals: "refunded", }, },
    });

    assert.equal(refund.status, "pending");
    assert.equal(refund.cause, "order-cancelled");
    assert.equal(refund.amount, PAID_AMOUNT);
    assert.deepEqual(outbox.docs[0]?.payload, { amount: PAID_AMOUNT, orderId: orderIdOf(payment), paymentId: payment.id, refundId, });
    assert.deepEqual(events.docs[0]?.metadata, { cause: "order-cancelled", refundId, stage: "opened", });
    await assert.rejects(openInTransaction(payload, payment, 1), /REFUND_EXCEEDS_PAID/u);
  });

  test("a refund amount that is not a positive integer is invalid", async () => {
    const payment = await paidPayment(payload);

    await assert.rejects(openInTransaction(payload, payment, 0), /REFUND_AMOUNT_INVALID/u);
  });

  test("two parallel refunds that together exceed the paid amount: exactly one opens", async () => {
    const payment = await paidPayment(payload);
    const results = await Promise.allSettled([
      openInTransaction(payload, payment, 300_000),
      openInTransaction(payload, payment, 300_000)
    ]);
    const pending = await payload.count({
      collection: "payment-refunds",
      overrideAccess: true,
      where: { payment: { equals: payment.id, }, },
    });

    assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
    const rejected = results.find((result) => result.status === "rejected");
    assert.match(String(rejected?.reason), /REFUND_EXCEEDS_PAID/u);
    assert.equal(pending.totalDocs, 1);
  });

  test("an admin settles a pending refund: the payment is refunded and the destination is cleared", async () => {
    const { paymentHandlers } = await import("@/modules/payments");
    const payment = await paidPayment(payload);
    const { refundId } = await openInTransaction(payload, payment, PAID_AMOUNT);
    await payload.update({
      collection: "payment-refunds",
      data: { destination: { cardNumber: null, holderName: "مشتری آزمایشی", sheba: SHEBA, }, },
      id: refundId,
      overrideAccess: true,
    });
    const transferReference = `transfer-${randomUUID()}`;
    const transferredAt = new Date().toISOString();
    const input = { refundId, transferReference, transferredAt, };

    const result = await paymentHandlers.settleRefund({
      errors: fixtureOperationErrors,
      input,
      operation,
      req: await localReq(payload, fixtureStaffUser("admin")),
    });
    const refund = await storedRefund(payload, refundId);
    const stored = await storedPayment(payload, payment.id);

    assert.deepEqual(result, {
      amount: PAID_AMOUNT,
      cause: "order-cancelled",
      hasDestination: false,
      id: refundId,
      status: "paid",
      transferReference,
      transferredAt,
    });
    assert.equal(refund.providerReference, transferReference);
    assert.deepEqual(refund.destination, { cardNumber: null, holderName: null, sheba: null, });
    assert.equal(stored.status, "refunded");
    assert.equal(stored.refundedAmount, PAID_AMOUNT);
    await assert.rejects(
      paymentHandlers.settleRefund({
        errors: fixtureOperationErrors,
        input: { ...input, transferReference: `transfer-${randomUUID()}`, },
        operation,
        req: await localReq(payload, fixtureStaffUser("admin")),
      }),
      hasStatus(409),
    );
  });

  test("an employee cannot settle a refund", async () => {
    const { paymentHandlers } = await import("@/modules/payments");
    const { cmsOperationAccess } = await import("@/shared/lib");
    const payment = await paidPayment(payload);
    const { refundId } = await openInTransaction(payload, payment, PAID_AMOUNT);
    const req = await localReq(payload, fixtureStaffUser("employee"));

    assert.equal(await cmsOperationAccess.payments?.settleRefund?.({ req, } as never), false);
    await assert.rejects(
      paymentHandlers.settleRefund({
        errors: fixtureOperationErrors,
        input: { refundId, transferReference: `transfer-${randomUUID()}`, transferredAt: new Date().toISOString(), },
        operation,
        req,
      }),
      hasStatus(403),
    );
    assert.equal((await storedRefund(payload, refundId)).status, "pending");
  });

  test("an admin rejects a pending refund: the destination is cleared and no total changes", async () => {
    const { paymentHandlers } = await import("@/modules/payments");
    const payment = await paidPayment(payload);
    const { refundId } = await openInTransaction(payload, payment, 200_000);
    await payload.update({
      collection: "payment-refunds",
      data: { destination: { cardNumber: null, holderName: "مشتری آزمایشی", sheba: SHEBA, }, },
      id: refundId,
      overrideAccess: true,
    });

    const result = await paymentHandlers.rejectRefund({
      errors: fixtureOperationErrors,
      input: { note: "حساب مقصد نامعتبر است.", refundId, },
      operation,
      req: await localReq(payload, fixtureStaffUser("admin")),
    });
    const refund = await storedRefund(payload, refundId);
    const stored = await storedPayment(payload, payment.id);

    assert.equal(result.status, "rejected");
    assert.equal(refund.rejectionNote, "حساب مقصد نامعتبر است.");
    assert.deepEqual(refund.destination, { cardNumber: null, holderName: null, sheba: null, });
    assert.equal(stored.status, "paid");
    assert.equal(stored.refundedAmount, 0);
  });

  test("a customer gives a refund destination: it is stored in canonical form", async () => {
    const { orderHandlers } = await import("@/modules/orders");
    const payment = await paidPayment(payload);
    const customerId = await customerIdOf(payload, payment);
    const { refundId } = await openInTransaction(payload, payment, PAID_AMOUNT);

    const result = await orderHandlers.submitRefundDestination({
      errors: fixtureOperationErrors,
      input: { customerId, holderName: "مریم رضایی", orderId: orderIdOf(payment), refundId, sheba: SHEBA, },
      operation,
      req: await customerReq(payload, customerId),
    });
    const refund = await storedRefund(payload, refundId);

    assert.equal(result.hasDestination, true);
    assert.equal(result.status, "pending");
    assert.deepEqual(refund.destination, { cardNumber: null, holderName: "مریم رضایی", sheba: SHEBA, });
  });

  test("a customer cannot give a destination for another customer's refund", async () => {
    const { orderHandlers } = await import("@/modules/orders");
    const payment = await paidPayment(payload);
    const other = await createFixtureCustomer(payload);
    const { refundId } = await openInTransaction(payload, payment, PAID_AMOUNT);

    await assert.rejects(
      orderHandlers.submitRefundDestination({
        errors: fixtureOperationErrors,
        input: { customerId: other.id, holderName: "مریم رضایی", orderId: orderIdOf(payment), refundId, sheba: SHEBA, },
        operation,
        req: await customerReq(payload, other.id),
      }),
      hasStatus(403),
    );
    assert.deepEqual((await storedRefund(payload, refundId)).destination, { cardNumber: null, holderName: null, sheba: null, });
  });

  test("a customer cannot give a destination for a refund of another order", async () => {
    const { orderHandlers } = await import("@/modules/orders");
    const payment = await paidPayment(payload);
    const customerId = await customerIdOf(payload, payment);
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await payload.findByID({ collection: "customers", depth: 0, id: customerId, overrideAccess: true, });
    const otherOrder = await createFixtureOrder(payload, { customer, items: [{ quantity: 1, variant, }], status: "paid", });
    const { refundId } = await openInTransaction(payload, payment, PAID_AMOUNT);

    await assert.rejects(
      orderHandlers.submitRefundDestination({
        errors: fixtureOperationErrors,
        input: { customerId, holderName: "مریم رضایی", orderId: otherOrder.id, refundId, sheba: SHEBA, },
        operation,
        req: await customerReq(payload, customerId),
      }),
      hasStatus(403),
    );
  });

  test("a settled refund takes no destination", async () => {
    const { orderHandlers } = await import("@/modules/orders");
    const { paymentHandlers } = await import("@/modules/payments");
    const payment = await paidPayment(payload);
    const customerId = await customerIdOf(payload, payment);
    const { refundId } = await openInTransaction(payload, payment, PAID_AMOUNT);
    await paymentHandlers.settleRefund({
      errors: fixtureOperationErrors,
      input: { refundId, transferReference: `transfer-${randomUUID()}`, transferredAt: new Date().toISOString(), },
      operation,
      req: await localReq(payload, fixtureStaffUser("admin")),
    });

    await assert.rejects(
      orderHandlers.submitRefundDestination({
        errors: fixtureOperationErrors,
        input: { cardNumber: "6037997500000006", customerId, holderName: "مریم رضایی", orderId: orderIdOf(payment), refundId, },
        operation,
        req: await customerReq(payload, customerId),
      }),
      hasStatus(409),
    );
    assert.deepEqual((await storedRefund(payload, refundId)).destination, { cardNumber: null, holderName: null, sheba: null, });
  });
  test("the order detail shows its refunds and asks for a destination until one is given", async () => {
    const { orderHandlers } = await import("@/modules/orders");
    const payment = await paidPayment(payload);
    const customerId = await customerIdOf(payload, payment);
    const orderId = orderIdOf(payment);
    const { refundId } = await openInTransaction(payload, payment, PAID_AMOUNT);

    const before = await orderHandlers.getForCustomer({
      errors: fixtureOperationErrors,
      input: { customerId, orderId, },
      operation,
      req: await customerReq(payload, customerId),
    });

    assert.ok(before.availableActions.includes("submit-refund-destination"));
    // The operation endpoint encodes the result: a one-way transform in the output schema fails here.
    const encoded = await z.encodeAsync(cmsOperations.orders.getForCustomer.output, before);
    assert.equal(encoded.address.phone, before.address.phone);
    assert.deepEqual(before.refunds, [{
      amount: PAID_AMOUNT,
      cause: "order-cancelled",
      hasDestination: false,
      id: refundId,
      status: "pending",
      transferReference: null,
      transferredAt: null,
    }]);

    await orderHandlers.submitRefundDestination({
      errors: fixtureOperationErrors,
      input: { customerId, holderName: "مریم رضایی", orderId, refundId, sheba: SHEBA, },
      operation,
      req: await customerReq(payload, customerId),
    });
    const after = await orderHandlers.getForCustomer({
      errors: fixtureOperationErrors,
      input: { customerId, orderId, },
      operation,
      req: await customerReq(payload, customerId),
    });

    assert.equal(after.availableActions.includes("submit-refund-destination"), false);
    assert.equal(after.refunds[0]?.hasDestination, true);
  });

  test("the order list asks for a destination only on the order whose pending refund has none", async () => {
    const { orderHandlers } = await import("@/modules/orders");
    const payment = await paidPayment(payload);
    const customerId = await customerIdOf(payload, payment);
    const customer = await payload.findByID({ collection: "customers", depth: 0, id: customerId, overrideAccess: true, });
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const otherOrder = await createFixtureOrder(payload, { customer, items: [{ quantity: 1, variant, }], status: "paid", });
    const { refundId } = await openInTransaction(payload, payment, PAID_AMOUNT);
    const list = async () => {
      const page = await orderHandlers.listForCustomer({
        errors: fixtureOperationErrors,
        input: { customerId, page: 1, pageSize: 10, },
        operation,
        req: await customerReq(payload, customerId),
      });

      return (id: number) => page.items.find((item) => item.id === id)?.availableActions ?? [];
    };
    const before = await list();

    assert.ok(before(orderIdOf(payment)).includes("submit-refund-destination"));
    assert.equal(before(otherOrder.id).includes("submit-refund-destination"), false);

    await orderHandlers.submitRefundDestination({
      errors: fixtureOperationErrors,
      input: { cardNumber: "6037997500000006", customerId, holderName: "مریم رضایی", orderId: orderIdOf(payment), refundId, },
      operation,
      req: await customerReq(payload, customerId),
    });
    const after = await list();

    assert.equal(after(orderIdOf(payment)).includes("submit-refund-destination"), false);
  });

  test("an empty-string Sheba is no destination: the detail and the list both still ask for one", async () => {
    const { orderHandlers } = await import("@/modules/orders");
    const payment = await paidPayment(payload);
    const customerId = await customerIdOf(payload, payment);
    const orderId = orderIdOf(payment);
    const { refundId } = await openInTransaction(payload, payment, PAID_AMOUNT);
    const detail = async () => orderHandlers.getForCustomer({
      errors: fixtureOperationErrors,
      input: { customerId, orderId, },
      operation,
      req: await customerReq(payload, customerId),
    });
    const listActions = async () => {
      const page = await orderHandlers.listForCustomer({
        errors: fixtureOperationErrors,
        input: { customerId, page: 1, pageSize: 10, },
        operation,
        req: await customerReq(payload, customerId),
      });

      return page.items.find((item) => item.id === orderId)?.availableActions ?? [];
    };

    await storeRawDestination(payload, refundId, { cardNumber: null, sheba: "", });
    const empty = await detail();

    assert.equal(empty.refunds[0]?.hasDestination, false);
    assert.ok(empty.availableActions.includes("submit-refund-destination"));
    assert.ok((await listActions()).includes("submit-refund-destination"));

    await storeRawDestination(payload, refundId, { cardNumber: "6037997500000006", sheba: "", });
    const card = await detail();

    assert.equal(card.refunds[0]?.hasDestination, true);
    assert.equal(card.availableActions.includes("submit-refund-destination"), false);
    assert.equal((await listActions()).includes("submit-refund-destination"), false);
  });

  test("the in-memory destination rule and its SQL form agree on every stored destination shape", async () => {
    const { awaitsRefundDestination, needsRefundDestination } = await import("./refund.service");
    const payment = await paidPayment(payload);
    const orderId = orderIdOf(payment);
    const { refundId } = await openInTransaction(payload, payment, PAID_AMOUNT);
    const fixtures = [
      { awaits: false, destination: { cardNumber: null, sheba: SHEBA, }, name: "sheba set", },
      { awaits: false, destination: { cardNumber: "6037997500000006", sheba: null, }, name: "card set", },
      { awaits: true, destination: { cardNumber: "", sheba: "", }, name: "both empty strings", },
      { awaits: true, destination: { cardNumber: null, sheba: null, }, name: "both null", }
    ] as const;

    for (const fixture of fixtures) {
      await storeRawDestination(payload, refundId, fixture.destination);
      const inMemory = awaitsRefundDestination([await storedRefund(payload, refundId)]);
      const inSql = await needsRefundDestination(await localReq(payload), orderId);

      assert.equal(inMemory, fixture.awaits, `in-memory rule, ${fixture.name}`);
      assert.equal(inSql, fixture.awaits, `SQL rule, ${fixture.name}`);
    }
  });
}
