import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { staffOrderViewSchema } from "@repo/contracts/cms";
import { createLocalReq } from "payload";
import * as z from "zod";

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

const operation = undefined as never;

const SHEBA = "IR580540105180021273113007";

async function staffReq(database: Payload, user: unknown): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.user = user as PayloadRequest["user"];

  return req;
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  // The helpers close over the narrowed client: `payload` is not narrowed inside a nested function.
  const database: Payload = payload;

  /** A processing order with a paid payment, cancelled by an admin: it holds one pending refund, with a destination by default. */
  async function cancelledOrderWithPendingRefund({ withDestination = true, } = {}) {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(database, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(database);
    const order = await createFixtureOrder(database, {
      customer,
      finalAmount: 150_000,
      items: [{ quantity: 1, variant, }],
      status: "processing",
    });
    const payment = await createFixturePaidPayment(database, { order, paidAmount: 150_000, });
    const admin = await createFixtureStaff(database, "admin");

    await orderHandlers.cancelByStaff({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, reason: "ناموجودی انبار", },
      operation,
      req: await staffReq(database, { ...admin, collection: "staff", }),
    });
    const refunds = await database.find({
      collection: "order-refunds",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      where: { payment: { equals: payment.id, }, },
    });
    const refund = refunds.docs[0];

    assert.ok(refund);
    if (withDestination) await database.update({
      collection: "order-refunds",
      data: { destination: { cardNumber: null, holderName: "مشتری آزمایشی", sheba: SHEBA, }, },
      id: refund.id,
      overrideAccess: true,
    });

    return { admin, order, refundId: refund.id, };
  }

  test("getForCustomer lists the lines in the order in which they were placed, as the receipt does", async () => {
    const { orderHandlers } = await import("./order.operations");
    const first = await createFixtureVariant(database, { stockQuantity: 3, });
    const second = await createFixtureVariant(database, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(database);
    const order = await createFixtureOrder(database, {
      customer,
      items: [{ quantity: 1, variant: first, }, { quantity: 2, variant: second, }],
      status: "processing",
    });
    const req = await createLocalReq({
      context: { skipRevalidate: true, },
      req: { headers: await customerAssertionHeaders(customer.id), },
    }, database);

    req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];
    const detail = await orderHandlers.getForCustomer({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, orderId: order.id, },
      operation,
      req,
    });

    assert.deepEqual(detail.items.map(({ quantity }) => quantity), [1, 2]);
  });

  test("getStaffView gives an employee the moves of a paid post order and its tracking need", async () => {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(database, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(database);
    const order = await createFixtureOrder(database, {
      customer,
      items: [{ quantity: 1, variant, }],
      shippingProvider: "post",
      status: "processing",
    });

    const view = await orderHandlers.getStaffView({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, },
      operation,
      req: await staffReq(database, fixtureStaffUser("employee")),
    });

    assert.deepEqual(view.actions, ["shipped"]);
    assert.equal(view.trackingRequired, true);
    assert.equal(view.order.id, order.id);
    assert.equal(view.order.trackingCode, null);
    assert.equal(view.order.trackingUrl, null);
    assert.deepEqual(view.receiver, {
      address: "تهران، تهران، خیابان آزمایش، پلاک 1",
      mobile: customer.phone,
      name: "مشتری آزمایشی",
      postalCode: "1234567890",
    });
    // The endpoint encodes the view; a schema with a one-way transform would throw here.
    assert.deepEqual((await z.encodeAsync(staffOrderViewSchema, view)).receiver, view.receiver);
  });

  test("getStaffView gives a shipped order its tracking link and offers the correction of its code", async () => {
    const { orderHandlers } = await import("./order.operations");
    const variant = await createFixtureVariant(database, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(database);
    const order = await createFixtureOrder(database, {
      customer,
      items: [{ quantity: 1, variant, }],
      shippingProvider: "post",
      status: "shipped",
    });

    await database.update({
      collection: "orders",
      context: { skipRevalidate: true, },
      data: {
        shippingMethodSnapshot: {
          ...order.shippingMethodSnapshot,
          trackingUrlTemplate: "https://tracking.post.ir/?id={code}",
        },
        trackingCode: "ABC-1",
      },
      id: order.id,
      overrideAccess: true,
    });
    const view = await orderHandlers.getStaffView({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, },
      operation,
      req: await staffReq(database, fixtureStaffUser("employee")),
    });

    assert.deepEqual(view.actions, ["delivered", "set-tracking-code"]);
    assert.equal(view.order.trackingUrl, "https://tracking.post.ir/?id=ABC-1");
  });

  test("getStaffView gives an admin the events in time order and the pending refund with its destination", async () => {
    const { orderHandlers } = await import("./order.operations");
    const { admin, order, refundId, } = await cancelledOrderWithPendingRefund();

    const view = await orderHandlers.getStaffView({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, },
      operation,
      req: await staffReq(database, { ...admin, collection: "staff", }),
    });

    assert.deepEqual(view.actions, []);
    assert.equal(view.order.status, "cancelled");
    // The cancellation opens the refund before it records its own event.
    assert.deepEqual(view.events.map((event) => [event.type, event.actorType]), [
      ["refunded", "staff"],
      ["cancelled", "staff"]
    ]);
    assert.deepEqual(
      view.refunds.map((refund) => [refund.id, refund.status, refund.destination]),
      [[refundId, "pending", { cardNumber: null, holderName: "مشتری آزمایشی", sheba: SHEBA, }]],
    );
  });

  test("getStaffView gives an employee the events but no refunds", async () => {
    const { orderHandlers } = await import("./order.operations");
    const { order, } = await cancelledOrderWithPendingRefund();

    const view = await orderHandlers.getStaffView({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, },
      operation,
      req: await staffReq(database, fixtureStaffUser("employee")),
    });

    assert.equal(view.events.length, 2);
    assert.deepEqual(view.refunds, []);
  });

  test("getStaffView gives an employee no refund destination action, as it reads no refunds", async () => {
    const { orderHandlers } = await import("./order.operations");
    const { order, } = await cancelledOrderWithPendingRefund({ withDestination: false, });
    const employeeView = await orderHandlers.getStaffView({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, },
      operation,
      req: await staffReq(database, fixtureStaffUser("employee")),
    });
    const adminView = await orderHandlers.getStaffView({
      errors: fixtureOperationErrors,
      input: { orderId: order.id, },
      operation,
      req: await staffReq(database, fixtureStaffUser("admin")),
    });

    assert.deepEqual(employeeView.refunds, []);
    assert.deepEqual(employeeView.order.availableActions, []);
    assert.deepEqual(adminView.order.availableActions, ["submit-refund-destination"]);
  });

  test("getStaffView answers a declared 404 for a missing order", async () => {
    const { orderHandlers } = await import("./order.operations");

    await assert.rejects(
      orderHandlers.getStaffView({
        errors: fixtureOperationErrors,
        input: { orderId: 2_000_000_000, },
        operation,
        req: await staffReq(database, fixtureStaffUser("admin")),
      }),
      { code: "NOT_FOUND", defined: true, status: 404, },
    );
  });
}
