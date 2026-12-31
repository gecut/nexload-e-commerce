import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { commitTransaction, createLocalReq, initTransaction } from "payload";

import type { Order } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixtureSdkAttempt,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";
import { relationId } from "../../shared/lib/relation-id.util";

const payload = await integrationPayload();

const ORDER_AMOUNT = 250_000;

const operation = undefined as never;

async function localReq(database: Payload, headers?: Headers): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  if (headers) req.headers = headers;
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

async function pendingOrder(database: Payload, paymentDeadline?: string): Promise<Order> {
  const variant = await createFixtureVariant(database, { stockQuantity: 3, });
  const customer = await createFixtureCustomer(database);

  return createFixtureOrder(database, { customer, finalAmount: ORDER_AMOUNT, items: [{ quantity: 1, variant, }], paymentDeadline, });
}

function invoiceOf(database: Payload, id: string | number) {
  return database.findByID({ collection: "payment-invoices", depth: 0, id: Number(id), overrideAccess: true, });
}

function orderOf(database: Payload, id: number) {
  return database.findByID({ collection: "orders", depth: 0, id, overrideAccess: true, });
}

/** Runs `work` on a fresh request inside a committed transaction, as an operation or job would. */
async function inTransaction<T>(database: Payload, work: (req: PayloadRequest) => Promise<T>): Promise<T> {
  const req = await localReq(database);

  await initTransaction(req);
  const result = await work(req);

  await commitTransaction(req);

  return result;
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("ensureTargetInvoice for an order returns the same invoice twice, in Toman, expiring at the payment deadline", async () => {
    const { ensureTargetInvoice } = await import("@/shared/lib");
    const order = await pendingOrder(payload);
    const target = { orderId: order.id, purpose: "full", targetType: "order", } as const;

    const first = await ensureTargetInvoice(await localReq(payload), target);
    const second = await ensureTargetInvoice(await localReq(payload), target);
    const invoice = await invoiceOf(payload, first.invoiceId);
    const payment = await payload.findByID({ collection: "payments", depth: 0, id: first.paymentId, overrideAccess: true, });

    assert.equal(second.invoiceId, first.invoiceId);
    assert.equal(second.paymentId, first.paymentId);
    assert.deepEqual({ amount: invoice.amount.amount, unit: invoice.amount.unit, }, { amount: ORDER_AMOUNT, unit: "IRT", });
    assert.equal(Date.parse(invoice.expiresAt ?? ""), Date.parse(order.paymentDeadline));
    assert.deepEqual({ refId: invoice.ref.refId, type: invoice.ref.type, }, { refId: String(order.id), type: "order", });
    assert.equal(String(invoice.owner), String(typeof order.customer === "number" ? order.customer : order.customer.id));
    assert.equal(invoice.status, "open");
    assert.equal(payment.invoice, Number(first.invoiceId));
  });

  test("a changed amount replaces the open invoice, and the payment follows it", async () => {
    const { ensureTargetInvoice } = await import("@/shared/lib");
    const order = await pendingOrder(payload);
    const target = { orderId: order.id, purpose: "full", targetType: "order", } as const;
    const first = await ensureTargetInvoice(await localReq(payload), target);

    await payload.update({ collection: "orders", data: { finalAmount: ORDER_AMOUNT + 50_000, }, id: order.id, overrideAccess: true, });
    const second = await ensureTargetInvoice(await localReq(payload), target);
    const secondInvoice = await invoiceOf(payload, second.invoiceId);
    const payment = await payload.findByID({ collection: "payments", depth: 0, id: second.paymentId, overrideAccess: true, });

    assert.notEqual(second.invoiceId, first.invoiceId);
    assert.equal((await invoiceOf(payload, first.invoiceId)).status, "cancelled");
    assert.equal(secondInvoice.status, "open");
    assert.equal(secondInvoice.amount.amount, 300_000);
    assert.equal(payment.invoice, Number(second.invoiceId));
    assert.equal(payment.amount, 300_000);
  });

  test("a kept paid invoice answers its own amount, not the amount due now", async () => {
    const { ensureTargetInvoice } = await import("@/shared/lib");
    const order = await pendingOrder(payload);
    const target = { orderId: order.id, purpose: "full", targetType: "order", } as const;
    const first = await ensureTargetInvoice(await localReq(payload), target);

    await payload.update({ collection: "payment-invoices", data: { status: "paid", }, id: Number(first.invoiceId), overrideAccess: true, });
    await payload.update({ collection: "orders", data: { finalAmount: ORDER_AMOUNT + 50_000, }, id: order.id, overrideAccess: true, });
    const kept = await ensureTargetInvoice(await localReq(payload), target);

    assert.equal(kept.invoiceId, first.invoiceId);
    assert.equal(kept.amount, ORDER_AMOUNT);
  });

  test("resolveInvoice for an expired order answers CONFLICT not-payable", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload, new Date(Date.now() - 60_000).toISOString());
    const customerId = typeof order.customer === "number" ? order.customer : order.customer.id;

    await assert.rejects(
      paymentHandlers.resolveInvoice({
        errors: fixtureOperationErrors,
        input: { customerId, target: { orderId: order.id, purpose: "full", targetType: "order", }, },
        operation,
        req: await localReq(payload, await customerAssertionHeaders(customerId)),
      }),
      (error: { code?: string; data?: unknown }) => error.code === "CONFLICT"
        && JSON.stringify(error.data) === JSON.stringify({ reason: "not-payable", }),
    );
  });

  test("resolveInvoice for a payable order answers its open invoice and amount", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const customerId = typeof order.customer === "number" ? order.customer : order.customer.id;

    const result = await paymentHandlers.resolveInvoice({
      errors: fixtureOperationErrors,
      input: { customerId, target: { orderId: order.id, purpose: "full", targetType: "order", }, },
      operation,
      req: await localReq(payload, await customerAssertionHeaders(customerId)),
    });

    assert.equal(result.amount, ORDER_AMOUNT);
    assert.equal((await invoiceOf(payload, result.invoiceId)).status, "open");
  });

  test("resolveInvoice answers payment-in-progress while an SDK attempt is verifying", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const customerId = typeof order.customer === "number" ? order.customer : order.customer.id;

    await createFixtureSdkAttempt(payload, { status: "verifying", target: { orderId: order.id, purpose: "full", targetType: "order", }, });

    await assert.rejects(
      paymentHandlers.resolveInvoice({
        errors: fixtureOperationErrors,
        input: { customerId, target: { orderId: order.id, purpose: "full", targetType: "order", }, },
        operation,
        req: await localReq(payload, await customerAssertionHeaders(customerId)),
      }),
      (error: { code?: string; data?: unknown }) => error.code === "CONFLICT"
        && JSON.stringify(error.data) === JSON.stringify({ reason: "payment-in-progress", }),
    );
  });

  // Zibal's verify deadline (30 min) plus the margin of the SDK (5 min): the window an attempt counts as a payment.
  const IN_WINDOW_AGE_MS = 34 * 60_000;
  const PAST_WINDOW_AGE_MS = 36 * 60_000;

  test("a verifying attempt younger than its method's verify window keeps the payment in progress", async () => {
    const { hasVerifyingInvoiceAttempt, invoiceRefOf } = await import("@/shared/lib");
    const order = await pendingOrder(payload);
    const target = { orderId: order.id, purpose: "full", targetType: "order", } as const;

    await createFixtureSdkAttempt(payload, { createdAt: new Date(Date.now() - IN_WINDOW_AGE_MS), status: "verifying", target, });

    assert.equal(await hasVerifyingInvoiceAttempt(await localReq(payload), [invoiceRefOf(target)]), true);
  });

  test("a verifying attempt of an unknown method type uses the largest registered verify window", async () => {
    const { hasVerifyingInvoiceAttempt, invoiceRefOf } = await import("@/shared/lib");
    const order = await pendingOrder(payload);
    const target = { orderId: order.id, purpose: "full", targetType: "order", } as const;

    const attempt = await createFixtureSdkAttempt(payload, {
      createdAt: new Date(Date.now() - IN_WINDOW_AGE_MS),
      methodType: "retired-gateway",
      status: "verifying",
      target,
    });

    assert.equal(await hasVerifyingInvoiceAttempt(await localReq(payload), [invoiceRefOf(target)]), true);
    await payload.update({
      collection: "payment-attempts",
      data: { createdAt: new Date(Date.now() - PAST_WINDOW_AGE_MS).toISOString(), },
      id: attempt.id,
      overrideAccess: true,
    });
    assert.equal(await hasVerifyingInvoiceAttempt(await localReq(payload), [invoiceRefOf(target)]), false);
  });

  test("a verifying attempt past its verify window no longer blocks resolveInvoice", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const { hasVerifyingInvoiceAttempt, invoiceRefOf } = await import("@/shared/lib");
    const order = await pendingOrder(payload);
    const customerId = typeof order.customer === "number" ? order.customer : order.customer.id;
    const target = { orderId: order.id, purpose: "full", targetType: "order", } as const;
    const abandoned = await createFixtureSdkAttempt(payload, {
      createdAt: new Date(Date.now() - PAST_WINDOW_AGE_MS),
      status: "verifying",
      target,
    });

    assert.equal(await hasVerifyingInvoiceAttempt(await localReq(payload), [invoiceRefOf(target)]), false);
    const result = await paymentHandlers.resolveInvoice({
      errors: fixtureOperationErrors,
      input: { customerId, target, },
      operation,
      req: await localReq(payload, await customerAssertionHeaders(customerId)),
    });

    // The invoice stays open, so the customer starts a new attempt on it; the abandoned one keeps its status.
    assert.equal(result.amount, ORDER_AMOUNT);
    assert.equal((await invoiceOf(payload, result.invoiceId)).status, "open");
    assert.equal(
      (await payload.findByID({ collection: "payment-attempts", depth: 0, id: abandoned.id, overrideAccess: true, })).status,
      "verifying",
    );
  });

  test("cancelling an order cancels its open invoice", async () => {
    const { applyOrderTransition } = await import("@/modules/orders");
    const { ensureTargetInvoice } = await import("@/shared/lib");
    const order = await pendingOrder(payload);
    const { invoiceId, } = await ensureTargetInvoice(await localReq(payload), { orderId: order.id, purpose: "full", targetType: "order", });

    const result = await inTransaction(payload, (req) => applyOrderTransition(req, {
      actor: { kind: "staff", role: "admin", },
      actorId: "1",
      actorName: "مدیر",
      orderId: order.id,
      reason: "درخواست مشتری",
      to: "cancelled",
    }));

    assert.ok(!("refused" in result));
    assert.equal((await invoiceOf(payload, invoiceId)).status, "cancelled");
  });

  test("the expiry job does not expire an order whose invoice the SDK marked paid (Review Focus 2)", async () => {
    const { expireOrder } = await import("@/modules/orders");
    const { ensureTargetInvoice } = await import("@/shared/lib");
    const order = await pendingOrder(payload, new Date(Date.now() - 60_000).toISOString());
    const { invoiceId, } = await ensureTargetInvoice(await localReq(payload), { orderId: order.id, purpose: "full", targetType: "order", });

    await payload.update({ collection: "payment-invoices", data: { status: "paid", }, id: Number(invoiceId), overrideAccess: true, });

    assert.equal(await expireOrder(await localReq(payload), order.id), false);
    assert.equal((await orderOf(payload, order.id)).status, "pending-payment");
  });

  test("the expiry job does not expire an order with a verifying SDK attempt", async () => {
    const { expireOrder } = await import("@/modules/orders");
    const order = await pendingOrder(payload, new Date(Date.now() - 60_000).toISOString());

    await createFixtureSdkAttempt(payload, { status: "verifying", target: { orderId: order.id, purpose: "full", targetType: "order", }, });

    assert.equal(await expireOrder(await localReq(payload), order.id), false);
    assert.equal((await orderOf(payload, order.id)).status, "pending-payment");
  });

  test("the expiry job waits for a customer who can still be at the provider, and no longer than the verify window", async () => {
    const { expireOrder } = await import("@/modules/orders");
    const order = await pendingOrder(payload, new Date(Date.now() - 60_000).toISOString());
    const target = { orderId: order.id, purpose: "full", targetType: "order", } as const;
    const attempt = await createFixtureSdkAttempt(payload, { status: "redirected", target, });
    const redirectedAt = async (ageMs: number) => payload.update({
      collection: "payment-attempts",
      data: { redirectedAt: new Date(Date.now() - ageMs).toISOString(), },
      id: attempt.id,
      overrideAccess: true,
    });

    await redirectedAt(IN_WINDOW_AGE_MS);
    assert.equal(await expireOrder(await localReq(payload), order.id), false);
    await redirectedAt(PAST_WINDOW_AGE_MS);
    assert.equal(await expireOrder(await localReq(payload), order.id), true);
    assert.equal((await orderOf(payload, order.id)).status, "expired");
  });

  test("the expiry job expires an order with no payment under way and cancels its invoice", async () => {
    const { expireOrder } = await import("@/modules/orders");
    const { ensureTargetInvoice } = await import("@/shared/lib");
    const order = await pendingOrder(payload, new Date(Date.now() - 60_000).toISOString());
    const { invoiceId, } = await ensureTargetInvoice(await localReq(payload), { orderId: order.id, purpose: "full", targetType: "order", });

    await createFixtureSdkAttempt(payload, { status: "created", target: { orderId: order.id, purpose: "full", targetType: "order", }, });

    assert.equal(await expireOrder(await localReq(payload), order.id), true);
    assert.equal((await orderOf(payload, order.id)).status, "expired");
    assert.equal((await invoiceOf(payload, invoiceId)).status, "cancelled");
  });

  test("describeAttempt of an unknown attempt answers NOT_FOUND", async () => {
    const { paymentHandlers } = await import("./payment.operations");

    await assert.rejects(
      paymentHandlers.describeAttempt({
        errors: fixtureOperationErrors,
        input: { attemptId: "999999999", customerId: 1, },
        operation,
        req: await localReq(payload),
      }),
      (error: { code?: string }) => error.code === "NOT_FOUND",
    );
  });

  test("describeAttempt names the attempt's target and status, with no settlement before the event handler ran", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const attempt = await createFixtureSdkAttempt(payload, { status: "verifying", target: { orderId: order.id, purpose: "full", targetType: "order", }, });

    const result = await paymentHandlers.describeAttempt({
      errors: fixtureOperationErrors,
      input: { attemptId: String(attempt.id), customerId: relationId(order.customer), },
      operation,
      req: await localReq(payload),
    });

    assert.deepEqual(result, {
      attemptStatus: "verifying",
      rejectionReason: null,
      settlement: null,
      target: { orderId: order.id, purpose: "full", targetType: "order", },
    });
  });
  test("describeAttempt answers NOT_FOUND to another customer and to no customer", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const stranger = await createFixtureCustomer(payload);
    const attempt = await createFixtureSdkAttempt(payload, { status: "verifying", target: { orderId: order.id, purpose: "full", targetType: "order", }, });

    for (const customerId of [stranger.id, null]) {
      await assert.rejects(
        paymentHandlers.describeAttempt({
          errors: fixtureOperationErrors,
          input: { attemptId: String(attempt.id), customerId, },
          operation,
          req: await localReq(payload),
        }),
        (error: { code?: string }) => error.code === "NOT_FOUND",
      );
    }
  });

  test("describeAttempt maps a late settlement on an expired order to order-expired and a mismatch to amount-mismatch", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const { ensureTargetInvoice } = await import("@/shared/lib");
    const order = await pendingOrder(payload);
    const { invoiceId, paymentId, } = await ensureTargetInvoice(await localReq(payload), { orderId: order.id, purpose: "full", targetType: "order", });
    const late = await createFixtureSdkAttempt(payload, { status: "created", target: { orderId: order.id, purpose: "full", targetType: "order", }, });
    const mismatched = await createFixtureSdkAttempt(payload, { status: "created", target: { orderId: order.id, purpose: "full", targetType: "order", }, });

    await payload.update({ collection: "orders", data: { status: "expired", }, id: order.id, overrideAccess: true, });
    for (const [attempt, kind] of [[late, "late"], [mismatched, "mismatch"]] as const) {
      await payload.create({
        collection: "payment-settlements",
        data: { amount: ORDER_AMOUNT, attempt: String(attempt.id), invoice: Number(invoiceId), kind, payment: paymentId, },
        overrideAccess: true,
      });
    }
    const describe = async (attemptId: number) => paymentHandlers.describeAttempt({
      errors: fixtureOperationErrors,
      input: { attemptId: String(attemptId), customerId: relationId(order.customer), },
      operation,
      req: await localReq(payload),
    });

    assert.deepEqual(
      { rejectionReason: (await describe(late.id)).rejectionReason, settlement: (await describe(late.id)).settlement, },
      { rejectionReason: "order-expired", settlement: "late", },
    );
    assert.equal((await describe(mismatched.id)).rejectionReason, "amount-mismatch");
  });
  test("resolveInvoice answers payment-in-progress for an invoice the SDK already marked paid", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const { ensureTargetInvoice } = await import("@/shared/lib");
    const order = await pendingOrder(payload);
    const customerId = typeof order.customer === "number" ? order.customer : order.customer.id;
    const { invoiceId, } = await ensureTargetInvoice(await localReq(payload), { orderId: order.id, purpose: "full", targetType: "order", });

    await payload.update({ collection: "payment-invoices", data: { status: "paid", }, id: Number(invoiceId), overrideAccess: true, });

    await assert.rejects(
      paymentHandlers.resolveInvoice({
        errors: fixtureOperationErrors,
        input: { customerId, target: { orderId: order.id, purpose: "full", targetType: "order", }, },
        operation,
        req: await localReq(payload, await customerAssertionHeaders(customerId)),
      }),
      (error: { code?: string; data?: unknown }) => error.code === "CONFLICT"
        && JSON.stringify(error.data) === JSON.stringify({ reason: "payment-in-progress", }),
    );
  });

}
