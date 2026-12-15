import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import { isUniqueViolation } from "@/shared/lib";

import type { Order } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureCustomOrder,
  createFixtureOrder,
  createFixturePaymentAttempt,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

// This file must run serially: one test mutates the shared `payment-attempts` hooks array and restores it in `finally`.
const payload = await integrationPayload();

const ORDER_AMOUNT = 250_000;

async function localReq(database: Payload, headers?: Headers): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  if (headers) req.headers = headers;
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

const operation = undefined as never;

async function pendingOrder(database: Payload, paymentDeadline?: string): Promise<Order> {
  const variant = await createFixtureVariant(database, { stockQuantity: 3, });
  const customer = await createFixtureCustomer(database);

  return createFixtureOrder(database, {
    customer,
    finalAmount: ORDER_AMOUNT,
    items: [{ quantity: 1, variant, }],
    paymentDeadline,
  });
}

function orderTarget(order: Order) {
  return { orderId: order.id, purpose: "full", targetType: "order", } as const;
}

function paymentOf(database: Payload, attempt: { payment: number | { id: number } }) {
  return database.findByID({
    collection: "payments",
    depth: 0,
    id: typeof attempt.payment === "number" ? attempt.payment : attempt.payment.id,
    overrideAccess: true,
  });
}

function outboxOf(database: Payload, paymentId: number) {
  return database.find({
    collection: "outbox-events",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    where: { aggregate: { equals: "payment", }, aggregateId: { equals: String(paymentId), }, },
  });
}

function refundsOf(database: Payload, paymentId: number) {
  return database.find({
    collection: "order-refunds",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    where: { payment: { equals: paymentId, }, },
  });
}

function storedAttempt(database: Payload, id: number) {
  return database.findByID({ collection: "legacy-payment-attempts", depth: 0, id, overrideAccess: true, });
}

function verificationRows(database: Payload, attemptId: number) {
  return database.count({
    collection: "legacy-payment-verifications",
    overrideAccess: true,
    where: { attempt: { equals: attemptId, }, },
  });
}

function orderEventTypes(database: Payload, orderId: number) {
  return database.find({
    collection: "order-events",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    sort: "id",
    where: { order: { equals: orderId, }, },
  }).then((result) => result.docs.map((event) => event.type));
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("prepare on a redirected attempt of a pending order answers verify and stores verifying", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });

    const result = await paymentHandlers.prepareVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });
    const stored = await storedAttempt(payload, attempt.id);

    assert.deepEqual(result, { amount: ORDER_AMOUNT, decision: "verify", outcome: null, reason: null, target: orderTarget(order), });
    assert.equal(stored.status, "verifying");
    assert.ok(stored.verifyingUntil && Date.parse(stored.verifyingUntil) > Date.now());
  });

  test("a second prepare within the lease answers in-progress", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });
    const input = { provider: "fixture", providerReference: authority, };

    await paymentHandlers.prepareVerification({ errors: fixtureOperationErrors, input, operation, req: await localReq(payload), });
    const second = await paymentHandlers.prepareVerification({
      errors: fixtureOperationErrors,
      input,
      operation,
      req: await localReq(payload),
    });

    assert.deepEqual(second, { amount: null, decision: "in-progress", outcome: null, reason: null, target: orderTarget(order), });
  });

  test("prepare on an order the expiry job expired rejects it as expired and writes one payment-rejected event", async () => {
    const { expireOrder } = await import("@/modules/orders");
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload, new Date(Date.now() - 60_000).toISOString());
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });

    assert.equal(await expireOrder(await localReq(payload), order.id), true);
    const result = await paymentHandlers.prepareVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });
    const stored = await storedAttempt(payload, attempt.id);
    const events = await orderEventTypes(payload, order.id);

    assert.deepEqual(result, {
      amount: null,
      decision: "reject",
      outcome: null,
      reason: "order-expired",
      target: orderTarget(order),
    });
    assert.equal(stored.status, "rejected");
    assert.equal(stored.rejectionReason, "order-expired");
    assert.equal(events.filter((type) => type === "payment-rejected").length, 1);
    const outbox = await outboxOf(payload, (await paymentOf(payload, attempt)).id);

    assert.deepEqual(
      outbox.docs.map((event) => [event.type, event.payload]),
      [["payment.rejected", { orderId: order.id, reason: "order-expired", }]],
    );
  });

  test("prepare for an unknown reference answers 404", async () => {
    const { paymentHandlers } = await import("./payment.operations");

    await assert.rejects(
      paymentHandlers.prepareVerification({
        errors: fixtureOperationErrors,
        input: { provider: "fixture", providerReference: `fixture-${randomUUID()}`, },
        operation,
        req: await localReq(payload),
      }),
      { status: 404, },
    );
  });

  test("the expiry job skips an overdue order with a verifying attempt", async () => {
    const { expireOrder } = await import("@/modules/orders");
    const order = await pendingOrder(payload, new Date(Date.now() - 60_000).toISOString());
    await createFixturePaymentAttempt(payload, {
      authority: `fixture-${randomUUID()}`,
      order,
      status: "verifying",
      verifyingUntil: new Date(Date.now() + 60_000).toISOString(),
    });

    const expired = await expireOrder(await localReq(payload), order.id);
    const stored = await payload.findByID({ collection: "orders", depth: 0, id: order.id, overrideAccess: true, });

    assert.equal(expired, false);
    assert.equal(stored.status, "pending-payment");
  });

  test("a customer cancel of an order with a verifying attempt answers 409", async () => {
    const { orderHandlers } = await import("@/modules/orders");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, { customer, items: [{ quantity: 1, variant, }], });
    await createFixturePaymentAttempt(payload, {
      authority: `fixture-${randomUUID()}`,
      order,
      status: "verifying",
      verifyingUntil: new Date(Date.now() + 60_000).toISOString(),
    });

    await assert.rejects(
      orderHandlers.cancel({
        errors: fixtureOperationErrors,
        input: { customerId: customer.id, orderId: order.id, reason: "منصرف شدم", },
        operation,
        req: await localReq(payload, await customerAssertionHeaders(customer.id)),
      }),
      { status: 409, },
    );
  });

  test("the customer summary of an order with a verifying attempt offers no action", async () => {
    const { orderHandlers } = await import("@/modules/orders");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, { customer, items: [{ quantity: 1, variant, }], });
    await createFixturePaymentAttempt(payload, {
      authority: `fixture-${randomUUID()}`,
      order,
      status: "verifying",
      verifyingUntil: new Date(Date.now() + 60_000).toISOString(),
    });
    const req = await localReq(payload, await customerAssertionHeaders(customer.id));

    const detail = await orderHandlers.getForCustomer({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, orderId: order.id, },
      operation,
      req,
    });
    const list = await orderHandlers.listForCustomer({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, page: 1, pageSize: 24, },
      operation,
      req,
    });

    assert.deepEqual(detail.availableActions, []);
    assert.deepEqual(list.items.map((item) => item.availableActions), [[]]);
  });

  test("recordVerification after prepare marks the order paid and writes the paid event", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });
    await paymentHandlers.prepareVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });

    const result = await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerData: { success: true, }, providerReference: authority, verifiedAmount: ORDER_AMOUNT, },
      operation,
      req: await localReq(payload),
    });
    const stored = await payload.findByID({ collection: "orders", depth: 0, id: order.id, overrideAccess: true, });
    const payment = await paymentOf(payload, attempt);
    const outbox = await outboxOf(payload, payment.id);

    assert.equal(result.status, "succeeded");
    assert.deepEqual(result.target, orderTarget(order));
    assert.equal(stored.status, "paid");
    assert.deepEqual(await orderEventTypes(payload, order.id), ["paid"]);
    assert.equal((await storedAttempt(payload, attempt.id)).status, "verified");
    assert.equal(payment.status, "paid");
    assert.equal(payment.paidAmount, ORDER_AMOUNT);
    assert.ok(payment.paidAt);
    assert.deepEqual(outbox.docs.map((event) => event.type), ["payment.verified"]);
    assert.equal((await verificationRows(payload, attempt.id)).totalDocs, 1);
  });

  test("a repeated recordVerification returns the stored result and writes nothing", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });
    await paymentHandlers.prepareVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });
    const input = { provider: "fixture", providerData: { success: true, }, providerReference: authority, verifiedAmount: ORDER_AMOUNT, };
    const first = await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input,
      operation,
      req: await localReq(payload),
    });
    const outboxBefore = await payload.count({ collection: "outbox-events", overrideAccess: true, });

    const second = await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input,
      operation,
      req: await localReq(payload),
    });
    const outboxAfter = await payload.count({ collection: "outbox-events", overrideAccess: true, });

    assert.deepEqual(second, first);
    assert.equal((await verificationRows(payload, attempt.id)).totalDocs, 1);
    assert.deepEqual(await orderEventTypes(payload, order.id), ["paid"]);
    assert.equal(outboxAfter.totalDocs, outboxBefore.totalDocs);
  });

  test("prepare on an attempt whose amount differs from the order total rejects it as amount-mismatch", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, {
      amount: ORDER_AMOUNT + 1,
      authority,
      order,
      status: "redirected",
    });

    const result = await paymentHandlers.prepareVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });
    const stored = await storedAttempt(payload, attempt.id);

    assert.deepEqual(result, {
      amount: null,
      decision: "reject",
      outcome: null,
      reason: "amount-mismatch",
      target: orderTarget(order),
    });
    assert.equal(stored.status, "rejected");
    assert.equal(stored.rejectionReason, "amount-mismatch");
  });

  test("a captured verification of an amount that differs from the attempt opens a refund of the captured amount and answers failed", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });
    await paymentHandlers.prepareVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });
    const input = {
      provider: "fixture",
      providerData: { success: true, },
      providerReference: authority,
      verifiedAmount: ORDER_AMOUNT - 1,
    };

    const result = await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input,
      operation,
      req: await localReq(payload),
    });
    const replay = await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input,
      operation,
      req: await localReq(payload),
    });
    const stored = await storedAttempt(payload, attempt.id);
    const payment = await paymentOf(payload, attempt);
    const refunds = await refundsOf(payload, payment.id);
    const storedOrder = await payload.findByID({ collection: "orders", depth: 0, id: order.id, overrideAccess: true, });

    assert.equal(result.status, "failed");
    assert.equal(replay.status, "failed");
    assert.equal(stored.status, "rejected");
    assert.equal(stored.rejectionReason, "amount-mismatch");
    assert.equal((await verificationRows(payload, attempt.id)).totalDocs, 1);
    assert.equal(payment.paidAmount, ORDER_AMOUNT - 1);
    assert.equal(storedOrder.status, "pending-payment");
    assert.deepEqual(
      refunds.docs.map((refund) => [refund.status, refund.amount, refund.cause]),
      [["pending", ORDER_AMOUNT - 1, "verification-incident"]],
    );
  });

  test("a failed verification of an amount that differs from the attempt answers 409 and keeps the attempt verifying", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });
    await paymentHandlers.prepareVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });

    await assert.rejects(
      paymentHandlers.recordVerification({
        errors: fixtureOperationErrors,
        input: {
          provider: "fixture",
          providerData: { success: false, },
          providerReference: authority,
          verifiedAmount: ORDER_AMOUNT - 1,
        },
        operation,
        req: await localReq(payload),
      }),
      { status: 409, },
    );

    assert.equal((await storedAttempt(payload, attempt.id)).status, "verifying");
    assert.equal((await verificationRows(payload, attempt.id)).totalDocs, 0);
  });

  test("a second capture on an already-paid order adds to paidAmount and opens a refund of the second capture", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const first = await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });
    await paymentHandlers.prepareVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });
    await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerData: { success: true, }, providerReference: authority, verifiedAmount: ORDER_AMOUNT, },
      operation,
      req: await localReq(payload),
    });
    // A second attempt of the same payment that the gateway also captured: a direct write models the race.
    const secondAuthority = `fixture-${randomUUID()}`;
    await payload.create({
      collection: "legacy-payment-attempts",
      context: { skipRevalidate: true, },
      data: {
        amount: ORDER_AMOUNT,
        authority: secondAuthority,
        expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
        idempotencyKey: randomUUID(),
        payment: typeof first.payment === "number" ? first.payment : first.payment.id,
        provider: "fixture",
        status: "verifying",
        verifyingUntil: new Date(Date.now() + 60_000).toISOString(),
      },
      overrideAccess: true,
    });

    const result = await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input: {
        provider: "fixture",
        providerData: { success: true, },
        providerReference: secondAuthority,
        verifiedAmount: ORDER_AMOUNT,
      },
      operation,
      req: await localReq(payload),
    });
    const payment = await paymentOf(payload, first);
    const refunds = await refundsOf(payload, payment.id);

    assert.equal(result.status, "succeeded");
    assert.equal(payment.status, "paid");
    assert.equal(payment.paidAmount, 2 * ORDER_AMOUNT);
    assert.deepEqual(
      refunds.docs.map((refund) => [refund.status, refund.amount, refund.cause]),
      [["pending", ORDER_AMOUNT, "verification-incident"]],
    );
  });

  test("a captured verification for an order that cannot be paid pays the payment and opens an incident refund", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });
    await paymentHandlers.prepareVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });
    // The order closes between prepare and record without closing the verifying attempt: a direct write models it.
    await payload.update({
      collection: "orders",
      context: { skipRevalidate: true, },
      data: { status: "cancelled", },
      id: order.id,
      overrideAccess: true,
    });

    const result = await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerData: { success: true, }, providerReference: authority, verifiedAmount: ORDER_AMOUNT, },
      operation,
      req: await localReq(payload),
    });
    const payment = await paymentOf(payload, attempt);
    const outbox = await outboxOf(payload, payment.id);
    const stored = await payload.findByID({ collection: "orders", depth: 0, id: order.id, overrideAccess: true, });

    assert.equal(result.status, "succeeded");
    assert.equal(payment.status, "paid");
    assert.equal(payment.paidAmount, ORDER_AMOUNT);
    assert.deepEqual(outbox.docs.map((event) => event.type), []);
    assert.equal(stored.status, "cancelled");
    const refunds = await refundsOf(payload, payment.id);

    assert.deepEqual(
      refunds.docs.map((refund) => [refund.status, refund.amount, refund.cause, refund.reason]),
      [["pending", ORDER_AMOUNT, "verification-incident", "پرداخت برای سفارشی ثبت شد که قابل پرداخت نبود."]],
    );
    const refundOpened = await payload.count({
      collection: "outbox-events",
      overrideAccess: true,
      where: { aggregateId: { equals: String(refunds.docs[0]?.id), }, type: { equals: "refund.opened", }, },
    });

    assert.equal(refundOpened.totalDocs, 1);
  });

  test("recordVerification of an attempt that is not verifying answers 409", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });

    await assert.rejects(
      paymentHandlers.recordVerification({
        errors: fixtureOperationErrors,
        input: { provider: "fixture", providerData: { success: true, }, providerReference: authority, verifiedAmount: ORDER_AMOUNT, },
        operation,
        req: await localReq(payload),
      }),
      { status: 409, },
    );
  });

  test("a failed verification fails the attempt and leaves the payment pending", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });
    await paymentHandlers.prepareVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });

    const result = await paymentHandlers.recordVerification({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerData: { success: false, }, providerReference: authority, verifiedAmount: ORDER_AMOUNT, },
      operation,
      req: await localReq(payload),
    });
    const stored = await storedAttempt(payload, attempt.id);
    const payment = await payload.findByID({
      collection: "payments",
      depth: 0,
      id: typeof attempt.payment === "number" ? attempt.payment : attempt.payment.id,
      overrideAccess: true,
    });

    assert.equal(result.status, "failed");
    assert.equal(stored.status, "failed");
    assert.equal(payment.status, "pending");
  });

  test("createAttempt twice with different keys leaves one attempt that is not expired", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, { customer, items: [{ quantity: 1, variant, }], });
    const headers = await customerAssertionHeaders(customer.id);

    for (let index = 0; index < 2; index += 1) {
      await paymentHandlers.createAttempt({
        errors: fixtureOperationErrors,
        input: { customerId: customer.id, idempotencyKey: randomUUID(), orderId: order.id, provider: "fixture", targetType: "order", },
        operation,
        req: await localReq(payload, headers),
      });
    }
    const attempts = await payload.find({
      collection: "legacy-payment-attempts",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      where: { "payment.order": { equals: order.id, }, },
    });

    assert.deepEqual(attempts.docs.map((attempt) => attempt.status).sort(), ["created", "expired"]);
  });

  test("createAttempt rolls back when an earlier attempt cannot be expired", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, { customer, items: [{ quantity: 1, variant, }], });
    const headers = await customerAssertionHeaders(customer.id);
    const create = async () => paymentHandlers.createAttempt({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, idempotencyKey: randomUUID(), orderId: order.id, provider: "fixture", targetType: "order", },
      operation,
      req: await localReq(payload, headers),
    });

    const first = await create();
    const hooks = payload.collections["legacy-payment-attempts"].config.hooks;
    const failExpiry: (typeof hooks.beforeChange)[number] = ({ data, operation: hookOperation, }) => {
      if (hookOperation === "update" && data.status === "expired") throw new Error("FIXTURE_EXPIRY_FAILED");

      return data;
    };
    hooks.beforeChange = [...hooks.beforeChange, failExpiry];

    try {
      await assert.rejects(create(), {
        cause: [{ id: first.attemptId, message: "FIXTURE_EXPIRY_FAILED", }],
        message: "PAYMENT_ATTEMPT_EXPIRY_FAILED",
      });
    } finally {
      hooks.beforeChange = hooks.beforeChange.filter((hook) => hook !== failExpiry);
    }
    const attempts = await payload.find({
      collection: "legacy-payment-attempts",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      where: { "payment.order": { equals: order.id, }, },
    });

    assert.deepEqual(attempts.docs.map((attempt) => attempt.status), ["created"]);
  });

  test("createAttempt while an attempt is verifying answers 409", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, { customer, items: [{ quantity: 1, variant, }], });
    await createFixturePaymentAttempt(payload, {
      authority: `fixture-${randomUUID()}`,
      order,
      status: "verifying",
      verifyingUntil: new Date(Date.now() + 60_000).toISOString(),
    });

    await assert.rejects(
      paymentHandlers.createAttempt({
        errors: fixtureOperationErrors,
        input: { customerId: customer.id, idempotencyKey: randomUUID(), orderId: order.id, provider: "fixture", targetType: "order", },
        operation,
        req: await localReq(payload, await customerAssertionHeaders(customer.id)),
      }),
      { status: 409, },
    );
  });

  test("a createAttempt replay of an expired attempt answers 409", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, { customer, items: [{ quantity: 1, variant, }], });
    const headers = await customerAssertionHeaders(customer.id);
    const firstKey = randomUUID();
    const create = async (idempotencyKey: string) => paymentHandlers.createAttempt({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, idempotencyKey, orderId: order.id, provider: "fixture", targetType: "order", },
      operation,
      req: await localReq(payload, headers),
    });

    await create(firstKey);
    await create(randomUUID());

    await assert.rejects(create(firstKey), { status: 409, });
  });

  test("createAttempt for a custom-order deposit opens an attempt of the deposit amount", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const customer = await createFixtureCustomer(payload);
    const customOrder = await createFixtureCustomOrder(payload, { customer, depositAmount: 400_000, orderTotal: 1_000_000, });

    const result = await paymentHandlers.createAttempt({
      errors: fixtureOperationErrors,
      input: {
        customerId: customer.id,
        customOrderId: customOrder.id,
        idempotencyKey: randomUUID(),
        provider: "fixture",
        purpose: "deposit",
        targetType: "custom-order",
      },
      operation,
      req: await localReq(payload, await customerAssertionHeaders(customer.id)),
    });
    const attempt = await storedAttempt(payload, Number(result.attemptId));
    const payment = await paymentOf(payload, attempt);

    assert.equal(result.amount, 400_000);
    assert.equal(attempt.status, "created");
    assert.deepEqual(
      { amount: payment.amount, customOrder: payment.customOrder, purpose: payment.purpose, targetType: payment.targetType, },
      { amount: 400_000, customOrder: customOrder.id, purpose: "deposit", targetType: "custom-order", },
    );
  });

  test("createAttempt refuses a custom-order balance while the deposit is awaited as not-payable", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const customer = await createFixtureCustomer(payload);
    const customOrder = await createFixtureCustomOrder(payload, { customer, });

    await assert.rejects(
      paymentHandlers.createAttempt({
        errors: fixtureOperationErrors,
        input: {
          customerId: customer.id,
          customOrderId: customOrder.id,
          idempotencyKey: randomUUID(),
          provider: "fixture",
          purpose: "balance",
          targetType: "custom-order",
        },
        operation,
        req: await localReq(payload, await customerAssertionHeaders(customer.id)),
      }),
      { data: { reason: "not-payable", }, status: 409, },
    );
  });

  test("createAttempt refuses balance <= 0", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const customer = await createFixtureCustomer(payload);
    const customOrder = await createFixtureCustomOrder(payload, { customer, depositAmount: 500_000, orderTotal: 1_000_000, });

    // The captured deposit covers the whole total: the balance is 1_000_000 + 0 + 0 - 1_000_000 = 0.
    await payload.create({
      collection: "payments",
      context: { skipRevalidate: true, },
      data: {
        amount: 500_000,
        customOrder: customOrder.id,
        paidAmount: 1_000_000,
        paidAt: new Date().toISOString(),
        purpose: "deposit",
        refundedAmount: 0,
        status: "paid",
        targetType: "custom-order",
      },
      overrideAccess: true,
    });
    await payload.update({
      collection: "custom-orders",
      context: { skipRevalidate: true, },
      data: { status: "awaiting-balance", },
      id: customOrder.id,
      overrideAccess: true,
    });

    await assert.rejects(
      paymentHandlers.createAttempt({
        errors: fixtureOperationErrors,
        input: {
          customerId: customer.id,
          customOrderId: customOrder.id,
          idempotencyKey: randomUUID(),
          provider: "fixture",
          purpose: "balance",
          targetType: "custom-order",
        },
        operation,
        req: await localReq(payload, await customerAssertionHeaders(customer.id)),
      }),
      { data: { reason: "nothing-to-pay", }, status: 409, },
    );
  });

  test("attachGatewayToken on an attempt a later createAttempt expired answers 409 and keeps it expired", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, { customer, items: [{ quantity: 1, variant, }], });
    const customerId = customer.id;
    const headers = await customerAssertionHeaders(customerId);
    const create = async () => paymentHandlers.createAttempt({
      errors: fixtureOperationErrors,
      input: { customerId, idempotencyKey: randomUUID(), orderId: order.id, provider: "fixture", targetType: "order", },
      operation,
      req: await localReq(payload, headers),
    });
    const first = await create();

    await create();

    await assert.rejects(
      paymentHandlers.attachGatewayToken({
        errors: fixtureOperationErrors,
        input: { attemptId: first.attemptId, customerId, gatewayToken: `fixture-${randomUUID()}`, },
        operation,
        req: await localReq(payload, headers),
      }),
      { status: 409, },
    );
    assert.equal((await storedAttempt(payload, Number(first.attemptId))).status, "expired");
  });

  test("recordGatewayFailure moves a redirected attempt to failed", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, { authority, order, status: "redirected", });

    const result = await paymentHandlers.recordGatewayFailure({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });

    assert.deepEqual(result, { target: orderTarget(order), });
    assert.equal((await storedAttempt(payload, attempt.id)).status, "failed");
  });

  test("recordGatewayFailure leaves a final attempt unchanged", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, { authority, order, status: "rejected", });

    await paymentHandlers.recordGatewayFailure({
      errors: fixtureOperationErrors,
      input: { provider: "fixture", providerReference: authority, },
      operation,
      req: await localReq(payload),
    });

    assert.equal((await storedAttempt(payload, attempt.id)).status, "rejected");
  });

  test("listStaleVerifications lists a verifying attempt whose lease has passed", async () => {
    const { paymentHandlers } = await import("./payment.operations");
    const order = await pendingOrder(payload);
    const authority = `fixture-${randomUUID()}`;
    const attempt = await createFixturePaymentAttempt(payload, {
      authority,
      order,
      status: "verifying",
      verifyingUntil: "1970-01-01T00:00:00.000Z",
    });

    try {
      const stale = await paymentHandlers.listStaleVerifications({
        errors: fixtureOperationErrors,
        input: { limit: 50, },
        operation,
        req: await localReq(payload),
      });

      assert.deepEqual(
        stale.filter((item) => item.providerReference === authority),
        [{ provider: "fixture", providerReference: authority, }],
      );
    } finally {
      // Later runs share the database: a stale row left behind would crowd the oldest-first list.
      await payload.update({ collection: "legacy-payment-attempts", data: { status: "failed", }, id: attempt.id, overrideAccess: true, });
    }
  });

  test("a second full payment for one order is a unique violation", async () => {
    const order = await pendingOrder(payload);
    const data = { amount: ORDER_AMOUNT, order: order.id, paidAmount: 0, purpose: "full", refundedAmount: 0, status: "pending", targetType: "order", } as const;

    await payload.create({ collection: "payments", context: { skipRevalidate: true, }, data, overrideAccess: true, });
    await assert.rejects(
      payload.create({ collection: "payments", context: { skipRevalidate: true, }, data, overrideAccess: true, }),
      (error) => isUniqueViolation(error, { collection: "payments", path: "", }),
    );
  });

  test("a second deposit payment for one custom order is a unique violation", async () => {
    const customOrder = await createFixtureCustomOrder(payload, { customer: await createFixtureCustomer(payload), });
    const data = {
      amount: customOrder.depositAmount,
      customOrder: customOrder.id,
      paidAmount: 0,
      purpose: "deposit",
      refundedAmount: 0,
      status: "pending",
      targetType: "custom-order",
    } as const;

    await payload.create({ collection: "payments", context: { skipRevalidate: true, }, data, overrideAccess: true, });
    await assert.rejects(
      payload.create({ collection: "payments", context: { skipRevalidate: true, }, data, overrideAccess: true, }),
      (error) => isUniqueViolation(error, { collection: "payments", path: "", }),
    );
  });

  test("a deposit and a balance payment for one custom order are both stored", async () => {
    const customOrder = await createFixtureCustomOrder(payload, { customer: await createFixtureCustomer(payload), });
    const base = { customOrder: customOrder.id, paidAmount: 0, refundedAmount: 0, status: "pending", targetType: "custom-order", } as const;

    await payload.create({
      collection: "payments",
      context: { skipRevalidate: true, },
      data: { ...base, amount: customOrder.depositAmount, purpose: "deposit", },
      overrideAccess: true,
    });
    await payload.create({
      collection: "payments",
      context: { skipRevalidate: true, },
      data: { ...base, amount: customOrder.orderTotal - customOrder.depositAmount, purpose: "balance", },
      overrideAccess: true,
    });

    const stored = await payload.find({
      collection: "payments",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      sort: "id",
      where: { customOrder: { equals: customOrder.id, }, },
    });

    assert.deepEqual(stored.docs.map((payment) => payment.purpose), ["deposit", "balance"]);
  });

  test("a deposit payment that names an order is rejected by the target invariant", async () => {
    const order = await pendingOrder(payload);

    await assert.rejects(
      payload.create({
        collection: "payments",
        context: { skipRevalidate: true, },
        data: { amount: ORDER_AMOUNT, order: order.id, paidAmount: 0, purpose: "deposit", refundedAmount: 0, status: "pending", targetType: "order", },
        overrideAccess: true,
      }),
      { status: 400, },
    );
  });
}
