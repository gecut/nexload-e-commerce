import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { createLocalReq } from "payload";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixturePaidPayment,
  createFixturePaymentAttempt,
  createFixtureStaff,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
  fixtureStaffUser,
} from "../../test/commerce-fixtures";
import { integrationPayload } from "../../test/integration";

const payload = await integrationPayload();

async function localReq(
  database: Payload,
  input: {
    headers?: Headers;
    user?: ReturnType<typeof fixtureServiceUser> | ReturnType<typeof fixtureStaffUser>;
  },
): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  if (input.headers) req.headers = input.headers;
  if (input.user) req.user = input.user as unknown as PayloadRequest["user"];

  return req;
}

const operation = undefined as never;

function refundsOf(database: Payload, paymentId: number) {
  return database.find({
    collection: "payment-refunds",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    where: { payment: { equals: paymentId, }, },
  });
}

function refundsOfOrder(database: Payload, orderId: number) {
  return database.count({
    collection: "payment-refunds",
    overrideAccess: true,
    where: { "payment.order": { equals: orderId, }, },
  });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a customer cancel of a pending order closes the attempt, restores stock and writes one outbox row", async () => {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, { customer, items: [{ quantity: 2, variant, }], });
    const attempt = await createFixturePaymentAttempt(payload, { order, status: "redirected", });
    const req = await localReq(payload, {
      headers: await customerAssertionHeaders(customer.id),
      user: fixtureServiceUser(),
    });

    const summary = await orderHandlers.cancel({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, orderId: order.id, reason: "منصرف شدم", },
      operation,
      req,
    });
    const storedAttempt = await payload.findByID({
      collection: "payment-attempts",
      depth: 0,
      id: attempt.id,
      overrideAccess: true,
    });
    const storedVariant = await payload.findByID({
      collection: "product-variants",
      depth: 0,
      id: variant.id,
      overrideAccess: true,
    });
    const outbox = await payload.find({
      collection: "outbox-events",
      depth: 0,
      overrideAccess: true,
      where: { aggregateId: { equals: String(order.id), }, },
    });

    assert.equal(summary.status, "cancelled");
    assert.equal(storedAttempt.status, "cancelled");
    assert.equal(storedVariant.stockQuantity, 5);
    assert.deepEqual(outbox.docs.map((event) => event.type), ["order.cancelled"]);
    assert.equal((await refundsOfOrder(payload, order.id)).totalDocs, 0);
  });

  test("a customer cancel of a paid order cancels it, restores stock and opens one pending refund of the paid amount", async () => {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, {
      customer,
      finalAmount: 200_000,
      items: [{ quantity: 2, variant, }],
      status: "paid",
    });
    const payment = await createFixturePaidPayment(payload, { order, paidAmount: 200_000, });
    const req = await localReq(payload, {
      headers: await customerAssertionHeaders(customer.id),
      user: fixtureServiceUser(),
    });

    const summary = await orderHandlers.cancel({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, orderId: order.id, reason: "منصرف شدم", },
      operation,
      req,
    });
    const storedVariant = await payload.findByID({
      collection: "product-variants",
      depth: 0,
      id: variant.id,
      overrideAccess: true,
    });
    const refunds = await refundsOf(payload, payment.id);

    assert.equal(summary.status, "cancelled");
    assert.deepEqual(summary.availableActions, ["submit-refund-destination"]);
    assert.equal(storedVariant.stockQuantity, 5);
    assert.deepEqual(
      refunds.docs.map((refund) => [refund.status, refund.amount, refund.cause, refund.reason, refund.requestedBy ?? null]),
      [["pending", 200_000, "order-cancelled", "منصرف شدم", null]],
    );
  });

  test("a customer cancel of a paid order answers 409 and opens no refund when the policy stops at pending-payment", async () => {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, {
      customer,
      finalAmount: 200_000,
      items: [{ quantity: 1, variant, }],
      status: "paid",
    });
    await createFixturePaidPayment(payload, { order, paidAmount: 200_000, });
    const previous = await payload.findGlobal({ depth: 0, overrideAccess: true, slug: "commerce-policy", });

    await payload.updateGlobal({
      context: { skipRevalidate: true, },
      data: { cancellation: { ...previous.cancellation, customerCancelUntil: "pending-payment", }, },
      overrideAccess: true,
      slug: "commerce-policy",
    });
    try {
      await assert.rejects(
        orderHandlers.cancel({
          errors: fixtureOperationErrors,
          input: { customerId: customer.id, orderId: order.id, reason: "منصرف شدم", },
          operation,
          req: await localReq(payload, {
            headers: await customerAssertionHeaders(customer.id),
            user: fixtureServiceUser(),
          }),
        }),
        { status: 409, },
      );
    } finally {
      await payload.updateGlobal({
        context: { skipRevalidate: true, },
        data: { cancellation: previous.cancellation, },
        overrideAccess: true,
        slug: "commerce-policy",
      });
    }
    const stored = await payload.findByID({ collection: "orders", depth: 0, id: order.id, overrideAccess: true, });

    assert.equal(stored.status, "paid");
    assert.equal((await refundsOfOrder(payload, order.id)).totalDocs, 0);
  });

  test("an admin cancelByStaff of a processing order opens a refund the admin requested, named in its order event", async () => {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, {
      customer,
      finalAmount: 150_000,
      items: [{ quantity: 1, variant, }],
      status: "processing",
    });
    const payment = await createFixturePaidPayment(payload, { order, paidAmount: 150_000, });
    const admin = await createFixtureStaff(payload, "admin");
    const req = await localReq(payload, { user: { ...admin, collection: "staff", } as never, });

    const summary = await orderHandlers.cancelByStaff({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, reason: "ناموجودی انبار", },
      operation,
      req,
    });
    const refunds = await refundsOf(payload, payment.id);

    assert.equal(summary.status, "cancelled");
    assert.deepEqual(
      refunds.docs.map((refund) => [refund.status, refund.amount, refund.cause, refund.requestedBy]),
      [["pending", 150_000, "order-cancelled", admin.id]],
    );
    const events = await payload.find({
      collection: "order-events",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      where: { and: [{ order: { equals: order.id, }, }, { type: { equals: "refunded", }, }], },
    });

    assert.deepEqual(
      events.docs.map((event) => [event.actorType, event.actorId, event.actorName]),
      [["staff", String(admin.id), "کارمند آزمایشی"]],
    );
  });

  test("an employee moves a paid order to processing", async () => {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, {
      customer,
      items: [{ quantity: 1, variant, }],
      status: "paid",
    });
    const req = await localReq(payload, { user: fixtureStaffUser("employee"), });

    const summary = await orderHandlers.transition({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, status: "processing", },
      operation,
      req,
    });

    assert.equal(summary.status, "processing");
  });

  test("an employee cancelByStaff on a paid order answers 403", async () => {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, {
      customer,
      items: [{ quantity: 1, variant, }],
      status: "paid",
    });
    const req = await localReq(payload, { user: fixtureStaffUser("employee"), });

    await assert.rejects(
      orderHandlers.cancelByStaff({
        errors: fixtureOperationErrors,
        input: { orderId: order.id, reason: "درخواست مشتری", },
        operation,
        req,
      }),
      { status: 403, },
    );
  });

  test("the expiry path moves an overdue order to expired and its created attempt to cancelled", async () => {
    const { expireOrder } = await import("../../jobs/order-expiry.task");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, {
      customer,
      items: [{ quantity: 1, variant, }],
      paymentDeadline: new Date(Date.now() - 60_000).toISOString(),
    });
    const attempt = await createFixturePaymentAttempt(payload, { order, status: "created", });
    const req = await localReq(payload, {});

    const expired = await expireOrder(req, order.id);
    const storedOrder = await payload.findByID({ collection: "orders", depth: 0, id: order.id, overrideAccess: true, });
    const storedAttempt = await payload.findByID({
      collection: "payment-attempts",
      depth: 0,
      id: attempt.id,
      overrideAccess: true,
    });

    assert.equal(expired, true);
    assert.equal(storedOrder.status, "expired");
    assert.equal(storedAttempt.status, "cancelled");
  });
}
