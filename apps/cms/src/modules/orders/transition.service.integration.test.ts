import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { createLocalReq } from "payload";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixturePaidPayment,
  createFixtureStaff,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
  fixtureStaffUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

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

/** Opens the order's SDK invoice, as `resolveInvoice` does before a payment starts; returns its id. */
async function openOrderInvoice(database: Payload, orderId: number): Promise<number> {
  const { ensureTargetInvoice } = await import("@/shared/lib");
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);
  const { invoiceId, } = await ensureTargetInvoice(req, { orderId, purpose: "full", targetType: "order", });

  return Number(invoiceId);
}

async function invoiceStatus(database: Payload, invoiceId: number): Promise<string> {
  return (await database.findByID({ collection: "payment-invoices", depth: 0, id: invoiceId, overrideAccess: true, })).status;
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

function refundsOfOrder(database: Payload, orderId: number) {
  return database.count({
    collection: "order-refunds",
    overrideAccess: true,
    where: { "payment.order": { equals: orderId, }, },
  });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a customer cancel of a pending order cancels its open invoice, restores stock and writes one outbox row", async () => {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, { customer, finalAmount: 250_000, items: [{ quantity: 2, variant, }], });
    const invoiceId = await openOrderInvoice(payload, order.id);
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
    const outbox = await payload.find({
      collection: "outbox-events",
      depth: 0,
      overrideAccess: true,
      where: { and: [{ aggregate: { equals: "order", }, }, { aggregateId: { equals: String(order.id), }, }], },
    });

    assert.equal(summary.status, "cancelled");
    assert.equal(await invoiceStatus(payload, invoiceId), "cancelled");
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

  test("the expiry path moves an overdue order to expired and cancels its open invoice", async () => {
    const { expireOrder } = await import("./expiry.job");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, {
      customer,
      finalAmount: 250_000,
      items: [{ quantity: 1, variant, }],
      paymentDeadline: new Date(Date.now() - 60_000).toISOString(),
    });
    const invoiceId = await openOrderInvoice(payload, order.id);
    const req = await localReq(payload, {});

    const expired = await expireOrder(req, order.id);
    const storedOrder = await payload.findByID({ collection: "orders", depth: 0, id: order.id, overrideAccess: true, });

    assert.equal(expired, true);
    assert.equal(storedOrder.status, "expired");
    assert.equal(await invoiceStatus(payload, invoiceId), "cancelled");
  });

  // The helpers close over the narrowed client: `payload` is not narrowed inside a nested function.
  const database: Payload = payload;

  async function shippableOrder(shippingProvider: "post" | "pickup", status: "processing" | "shipped" = "processing") {
    const variant = await createFixtureVariant(database, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(database);

    return createFixtureOrder(database, { customer, items: [{ quantity: 1, variant, }], shippingProvider, status, });
  }

  function storedOrder(orderId: number) {
    return database.findByID({ collection: "orders", depth: 0, id: orderId, overrideAccess: true, });
  }

  function orderEventsOf(orderId: number) {
    return database.find({
      collection: "order-events",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      sort: "createdAt",
      where: { order: { equals: orderId, }, },
    });
  }

  async function outboxRowsOf(orderId: number) {
    const rows = await database.count({
      collection: "outbox-events",
      overrideAccess: true,
      where: { and: [{ aggregate: { equals: "order", }, }, { aggregateId: { equals: String(orderId), }, }], },
    });

    return rows.totalDocs;
  }

  test("shipping a post order without a tracking code answers 409 and leaves it processing", async () => {
    const { orderHandlers } = await import("./order.operations");
    const order = await shippableOrder("post");
    const req = await localReq(payload, { user: fixtureStaffUser("employee"), });

    await assert.rejects(
      orderHandlers.transition({
        errors: fixtureOperationErrors,
        input: { orderId: order.id, status: "shipped", },
        operation,
        req,
      }),
      { status: 409, },
    );
    assert.equal((await storedOrder(order.id)).status, "processing");
  });

  test("shipping a post order with a tracking code stores the code and the shipment time", async () => {
    const { orderHandlers } = await import("./order.operations");
    const order = await shippableOrder("post");
    const req = await localReq(payload, { user: fixtureStaffUser("employee"), });

    const summary = await orderHandlers.transition({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, status: "shipped", trackingCode: "ABC-123", },
      operation,
      req,
    });
    const stored = await storedOrder(order.id);

    assert.equal(summary.status, "shipped");
    assert.equal(stored.trackingCode, "ABC-123");
    assert.ok(stored.shippedAt);
    assert.equal(stored.deliveredAt ?? null, null);
  });

  test("a pickup order ships without a tracking code", async () => {
    const { orderHandlers } = await import("./order.operations");
    const order = await shippableOrder("pickup");
    const req = await localReq(payload, { user: fixtureStaffUser("employee"), });

    const summary = await orderHandlers.transition({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, status: "shipped", },
      operation,
      req,
    });
    const stored = await storedOrder(order.id);

    assert.equal(summary.status, "shipped");
    assert.equal(stored.trackingCode ?? null, null);
    assert.ok(stored.shippedAt);
  });

  test("a tracking code with a target other than shipped answers 400", async () => {
    const { orderHandlers } = await import("./order.operations");
    const order = await shippableOrder("post", "shipped");
    const req = await localReq(payload, { user: fixtureStaffUser("employee"), });

    await assert.rejects(
      orderHandlers.transition({
        errors: fixtureOperationErrors,
        input: { orderId: order.id, status: "delivered", trackingCode: "ABC-123", },
        operation,
        req,
      }),
      { status: 400, },
    );
    assert.equal((await storedOrder(order.id)).status, "shipped");
  });

  test("delivering a shipped order stores the delivery time", async () => {
    const { orderHandlers } = await import("./order.operations");
    const order = await shippableOrder("post", "shipped");
    const req = await localReq(payload, { user: fixtureStaffUser("employee"), });

    await orderHandlers.transition({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, status: "delivered", },
      operation,
      req,
    });

    assert.ok((await storedOrder(order.id)).deliveredAt);
  });

  test("a code set while processing lets the order ship without a code in the transition", async () => {
    const { orderHandlers } = await import("./order.operations");
    const order = await shippableOrder("post");
    const req = await localReq(payload, { user: fixtureStaffUser("employee"), });

    const set = await orderHandlers.setTrackingCode({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, trackingCode: "PRE-42", },
      operation,
      req,
    });
    const shipped = await orderHandlers.transition({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, status: "shipped", },
      operation,
      req: await localReq(payload, { user: fixtureStaffUser("employee"), }),
    });
    const stored = await storedOrder(order.id);
    const events = await orderEventsOf(order.id);

    assert.equal(set.status, "processing");
    assert.equal(shipped.status, "shipped");
    assert.equal(stored.trackingCode, "PRE-42");
    assert.deepEqual(events.docs.map((event) => event.type), ["shipped"]);
  });

  test("correcting the code of a shipped order writes a correction event and no outbox row", async () => {
    const { orderHandlers } = await import("./order.operations");
    const order = await shippableOrder("post", "shipped");
    const outboxBefore = await outboxRowsOf(order.id);
    const req = await localReq(payload, { user: fixtureStaffUser("admin"), });

    const summary = await orderHandlers.setTrackingCode({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, trackingCode: "FIX-777", },
      operation,
      req,
    });
    const events = await orderEventsOf(order.id);

    assert.equal(summary.status, "shipped");
    assert.equal((await storedOrder(order.id)).trackingCode, "FIX-777");
    assert.deepEqual(
      events.docs.map((event) => [event.type, event.metadata]),
      [["shipped", { correction: true, trackingCode: "FIX-777", }]],
    );
    assert.equal(await outboxRowsOf(order.id), outboxBefore);
  });

  test("setTrackingCode answers 409 for a paid order and 403 for a non-staff caller", async () => {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const paid = await createFixtureOrder(payload, {
      customer,
      items: [{ quantity: 1, variant, }],
      shippingProvider: "post",
      status: "paid",
    });

    await assert.rejects(
      orderHandlers.setTrackingCode({
        errors: fixtureOperationErrors,
        input: { orderId: paid.id, trackingCode: "ABC-123", },
        operation,
        req: await localReq(payload, { user: fixtureStaffUser("employee"), }),
      }),
      { status: 409, },
    );
    await assert.rejects(
      orderHandlers.setTrackingCode({
        errors: fixtureOperationErrors,
        input: { orderId: paid.id, trackingCode: "ABC-123", },
        operation,
        req: await localReq(payload, { user: fixtureServiceUser(), }),
      }),
      { status: 403, },
    );
    assert.equal((await storedOrder(paid.id)).trackingCode ?? null, null);
  });

  test("setTrackingCode answers 403 to the customer who owns the order and lets staff set it", async () => {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, {
      customer,
      items: [{ quantity: 1, variant, }],
      shippingProvider: "post",
      status: "processing",
    });
    const customerReq = await localReq(payload, {});

    customerReq.user = { ...customer, collection: "customers", } as unknown as PayloadRequest["user"];

    await assert.rejects(
      orderHandlers.setTrackingCode({
        errors: fixtureOperationErrors,
        input: { orderId: order.id, trackingCode: "OWN-123", },
        operation,
        req: customerReq,
      }),
      { status: 403, },
    );
    assert.equal((await storedOrder(order.id)).trackingCode ?? null, null);

    const summary = await orderHandlers.setTrackingCode({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, trackingCode: "STF-123", },
      operation,
      req: await localReq(payload, { user: fixtureStaffUser("employee"), }),
    });

    assert.equal(summary.status, "processing");
    assert.equal((await storedOrder(order.id)).trackingCode, "STF-123");
  });

  test("a missing order answers a declared 404 to getForCustomer and a declared 403 to cancel", async () => {
    const { orderHandlers } = await import("./order.operations");
    const customer = await createFixtureCustomer(payload);
    const customerReq = async () => localReq(payload, {
      headers: await customerAssertionHeaders(customer.id),
      user: fixtureServiceUser(),
    });
    const missingId = 2_000_000_000;

    await assert.rejects(
      orderHandlers.getForCustomer({
        errors: fixtureOperationErrors,
        input: { customerId: customer.id, orderId: missingId, },
        operation,
        req: await customerReq(),
      }),
      { code: "NOT_FOUND", defined: true, status: 404, },
    );
    await assert.rejects(
      orderHandlers.cancel({
        errors: fixtureOperationErrors,
        input: { customerId: customer.id, orderId: missingId, reason: "منصرف شدم", },
        operation,
        req: await customerReq(),
      }),
      { code: "FORBIDDEN", defined: true, status: 403, },
    );
  });

  test("a missing order answers a declared 404 to the staff transition, cancel and tracking code", async () => {
    const { orderHandlers } = await import("./order.operations");
    const missingId = 2_000_000_000;
    const notFound = { code: "NOT_FOUND", defined: true, status: 404, };

    await assert.rejects(
      orderHandlers.transition({
        errors: fixtureOperationErrors,
        input: { orderId: missingId, status: "processing", },
        operation,
        req: await localReq(payload, { user: fixtureStaffUser("employee"), }),
      }),
      notFound,
    );
    await assert.rejects(
      orderHandlers.cancelByStaff({
        errors: fixtureOperationErrors,
        input: { orderId: missingId, reason: "ناموجودی انبار", },
        operation,
        req: await localReq(payload, { user: fixtureStaffUser("admin"), }),
      }),
      notFound,
    );
    await assert.rejects(
      orderHandlers.setTrackingCode({
        errors: fixtureOperationErrors,
        input: { orderId: missingId, trackingCode: "PRE-42", },
        operation,
        req: await localReq(payload, { user: fixtureStaffUser("employee"), }),
      }),
      notFound,
    );
  });
}
