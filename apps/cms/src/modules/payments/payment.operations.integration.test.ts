import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { createLocalReq } from "payload";

import { isUniqueViolation } from "@/shared/lib";

import type { Order } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureCustomOrder,
  createFixtureOrder,
  createFixtureSdkAttempt,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const ORDER_AMOUNT = 250_000;

async function localReq(database: Payload, headers?: Headers): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  if (headers) req.headers = headers;
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

const operation = undefined as never;

async function pendingOrder(database: Payload): Promise<Order> {
  const variant = await createFixtureVariant(database, { stockQuantity: 3, });
  const customer = await createFixtureCustomer(database);

  return createFixtureOrder(database, {
    customer,
    finalAmount: ORDER_AMOUNT,
    items: [{ quantity: 1, variant, }],
  });
}

function orderTarget(order: Order) {
  return { orderId: order.id, purpose: "full", targetType: "order", } as const;
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a customer cancel of an order with a verifying attempt answers 409", async () => {
    const { orderHandlers } = await import("@/modules/orders");
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, { customer, finalAmount: ORDER_AMOUNT, items: [{ quantity: 1, variant, }], });
    await createFixtureSdkAttempt(payload, { status: "verifying", target: orderTarget(order), });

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
    const order = await createFixtureOrder(payload, { customer, finalAmount: ORDER_AMOUNT, items: [{ quantity: 1, variant, }], });
    await createFixtureSdkAttempt(payload, { status: "verifying", target: orderTarget(order), });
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
