import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import {
  anonymousAssertionHeaders,
  createFixtureAddress,
  createFixtureCart,
  createFixtureCustomer,
  createFixtureOrder,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;

async function serviceReq(database: Payload, headers: Headers): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.headers = headers;
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

async function currentSessionVersion(database: Payload, customerId: number): Promise<number> {
  const customer = await database.findByID({ collection: "customers", depth: 0, id: customerId, overrideAccess: true, });

  return customer.sessionVersion;
}

const unauthorized = { code: "UNAUTHORIZED", status: 401, };

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("an assertion for the current version passes and the same assertion answers 401 after the version rises", async () => {
    const { bumpSessionVersion } = await import("./session-version");
    const { orderHandlers } = await import("../orders/order.operations");
    const customer = await createFixtureCustomer(payload);
    const headers = await customerAssertionHeaders(customer.id, 1);
    const list = async () => orderHandlers.listForCustomer({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, page: 1, pageSize: 24, },
      operation,
      req: await serviceReq(payload, headers),
    });

    assert.deepEqual((await list()).items, []);

    await bumpSessionVersion(await serviceReq(payload, new Headers()), customer.id);

    await assert.rejects(list(), unauthorized);
  });

  test("a disabled customer answers 401 on carts, checkout and payments", async () => {
    const { cartHandlers } = await import("../carts/cart.operations");
    const { checkoutHandlers } = await import("../checkout/checkout.operations");
    const { paymentHandlers } = await import("../payments/payment.operations");
    const variant = await createFixtureVariant(payload, { published: true, stockQuantity: 3, });
    const customer = await createFixtureCustomer(payload);
    const address = await createFixtureAddress(payload, customer);
    const order = await createFixtureOrder(payload, { customer, items: [{ quantity: 1, variant, }], });

    await payload.update({
      collection: "customers",
      context: { skipRevalidate: true, },
      data: { status: "disabled", },
      id: customer.id,
      overrideAccess: true,
    });
    const sessionVersion = await currentSessionVersion(payload, customer.id);

    assert.equal(sessionVersion, 2);

    const headers = await customerAssertionHeaders(customer.id, sessionVersion);

    await assert.rejects(
      cartHandlers.get({
        errors: fixtureOperationErrors,
        input: { customerId: customer.id, },
        operation,
        req: await serviceReq(payload, headers),
      }),
      unauthorized,
    );
    await assert.rejects(
      checkoutHandlers.preview({
        errors: fixtureOperationErrors,
        input: { addressId: address.id, customerId: customer.id, },
        operation,
        req: await serviceReq(payload, headers),
      }),
      unauthorized,
    );
    await assert.rejects(
      paymentHandlers.createAttempt({
        errors: fixtureOperationErrors,
        input: { customerId: customer.id, idempotencyKey: randomUUID(), orderId: order.id, provider: "fixture", },
        operation,
        req: await serviceReq(payload, headers),
      }),
      unauthorized,
    );
  });

  test("a guest cart call with an anonymous assertion still succeeds", async () => {
    const { cartHandlers } = await import("../carts/cart.operations");
    const variant = await createFixtureVariant(payload, { published: true, stockQuantity: 3, });
    const anonymousSessionId = randomUUID();

    await createFixtureCart(payload, { anonymousSessionId, items: [{ quantity: 2, variant, }], });

    const cart = await cartHandlers.get({
      errors: fixtureOperationErrors,
      input: { anonymousSessionId, },
      operation,
      req: await serviceReq(payload, await anonymousAssertionHeaders(anonymousSessionId)),
    });

    assert.equal(cart.items.length, 1);
  });
}
