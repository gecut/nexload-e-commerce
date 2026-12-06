import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import type { Customer } from "../../generated/payload-types";

import {
  createFixtureAddress,
  createFixtureCart,
  createFixtureCustomer,
  createFixtureShippingMethod,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;

async function serviceReq(database: Payload, customerId: number): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.headers = await customerAssertionHeaders(customerId);
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

async function checkoutFixture(database: Payload) {
  const variant = await createFixtureVariant(database, { published: true, stockQuantity: 5, });
  const customer = await createFixtureCustomer(database);
  const address = await createFixtureAddress(database, customer);
  const shipping = await createFixtureShippingMethod(database);

  await createFixtureCart(database, { customer, items: [{ quantity: 2, variant, }], });

  return { address, customer, shipping, variant, };
}

async function placeOrder(
  database: Payload,
  input: { addressId: number; customer: Pick<Customer, "id">; idempotencyKey: string; shippingMethodId: number },
) {
  const { checkoutHandlers } = await import("./order-placement.operations");

  return checkoutHandlers.placeOrder({
    errors: fixtureOperationErrors,
    input: {
      addressId: input.addressId,
      customerId: input.customer.id,
      idempotencyKey: input.idempotencyKey,
      shippingMethodId: input.shippingMethodId,
    },
    operation,
    req: await serviceReq(database, input.customer.id),
  });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("two parallel placeOrder calls with different keys create one order and reserve stock once", async () => {
    const { address, customer, shipping, variant, } = await checkoutFixture(payload);

    const [first, second] = await Promise.all([
      placeOrder(payload, { addressId: address.id, customer, idempotencyKey: randomUUID(), shippingMethodId: shipping.id, }),
      placeOrder(payload, { addressId: address.id, customer, idempotencyKey: randomUUID(), shippingMethodId: shipping.id, }),
    ]);
    const orders = await payload.find({
      collection: "orders",
      depth: 0,
      overrideAccess: true,
      where: { customer: { equals: customer.id, }, },
    });
    const storedVariant = await payload.findByID({
      collection: "product-variants",
      depth: 0,
      id: variant.id,
      overrideAccess: true,
    });

    assert.equal(orders.totalDocs, 1);
    assert.equal(storedVariant.stockQuantity, 3);
    assert.equal(first.id, second.id);
  });

  test("two parallel placeOrder calls with the same key return the same order", async () => {
    const { address, customer, shipping, } = await checkoutFixture(payload);
    const idempotencyKey = randomUUID();

    const [first, second] = await Promise.all([
      placeOrder(payload, { addressId: address.id, customer, idempotencyKey, shippingMethodId: shipping.id, }),
      placeOrder(payload, { addressId: address.id, customer, idempotencyKey, shippingMethodId: shipping.id, }),
    ]);

    assert.equal(first.id, second.id);
  });

  test("a repeat placeOrder after the order was cancelled returns the cancelled order", async () => {
    const { address, customer, shipping, } = await checkoutFixture(payload);
    const idempotencyKey = randomUUID();
    const placed = await placeOrder(payload, {
      addressId: address.id,
      customer,
      idempotencyKey,
      shippingMethodId: shipping.id,
    });

    await payload.update({
      collection: "orders",
      context: { skipRevalidate: true, },
      data: { status: "cancelled", },
      id: placed.id,
      overrideAccess: true,
    });
    const repeated = await placeOrder(payload, {
      addressId: address.id,
      customer,
      idempotencyKey,
      shippingMethodId: shipping.id,
    });

    assert.deepEqual({ id: repeated.id, status: repeated.status, }, { id: placed.id, status: "cancelled", });
  });
}
