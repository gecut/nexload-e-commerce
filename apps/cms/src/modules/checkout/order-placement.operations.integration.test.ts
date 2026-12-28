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
  fixturePlaceOrderErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;

// A free-shipping threshold far above the cart, so a store-wide threshold never applies.
const NEVER_FREE = 100_000_000;

async function serviceReq(database: Payload, customerId: number): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.headers = await customerAssertionHeaders(customerId);
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

/** A customer with a cart of two 100,000 Toman units: a subtotal of 200,000 Toman. */
async function cartFixture(database: Payload) {
  const variant = await createFixtureVariant(database, { published: true, stockQuantity: 5, });
  const customer = await createFixtureCustomer(database);

  await createFixtureCart(database, { customer, items: [{ quantity: 2, variant, }], });

  return { customer, variant, };
}

async function preview(
  database: Payload,
  input: { addressId?: number; customer: Pick<Customer, "id">; shippingMethodId?: number },
) {
  const { checkoutHandlers } = await import("./order-placement.operations");

  return checkoutHandlers.preview({
    errors: fixtureOperationErrors,
    input: {
      ...(input.addressId === undefined ? {} : { addressId: input.addressId, }),
      customerId: input.customer.id,
      ...(input.shippingMethodId === undefined ? {} : { shippingMethodId: input.shippingMethodId, }),
    },
    operation,
    req: await serviceReq(database, input.customer.id),
  });
}

async function placeOrder(
  database: Payload,
  input: { addressId: number; customer: Pick<Customer, "id">; expectedTotal: number; shippingMethodId: number },
) {
  const { checkoutHandlers } = await import("./order-placement.operations");

  return checkoutHandlers.placeOrder({
    errors: fixturePlaceOrderErrors,
    input: {
      addressId: input.addressId,
      customerId: input.customer.id,
      expectedTotal: input.expectedTotal,
      idempotencyKey: randomUUID(),
      shippingMethodId: input.shippingMethodId,
    },
    operation,
    req: await serviceReq(database, input.customer.id),
  });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a method limited to another province is not offered and placing an order with it answers a changed price", async () => {
    const { customer, } = await cartFixture(payload);
    const address = await createFixtureAddress(payload, customer);
    const isfahanOnly = await createFixtureShippingMethod(payload, { provinces: ["isfahan"], });
    const tehranOnly = await createFixtureShippingMethod(payload, { provinces: ["tehran"], });

    const result = await preview(payload, { addressId: address.id, customer, });
    const offered = result.availableShippingMethods.map(({ id, }) => id);

    assert.equal(offered.includes(isfahanOnly.id), false);
    assert.equal(offered.includes(tehranOnly.id), true);
    await assert.rejects(
      placeOrder(payload, { addressId: address.id, customer, expectedTotal: 250_000, shippingMethodId: isfahanOnly.id, }),
      { code: "PRICE_CHANGED", status: 409, },
    );
  });

  test("a pay-on-delivery method charges no shipping and records its payment mode in the snapshot", async () => {
    const { customer, } = await cartFixture(payload);
    const address = await createFixtureAddress(payload, customer);
    const method = await createFixtureShippingMethod(payload, {
      freeAbove: NEVER_FREE,
      paymentMode: "pay-on-delivery",
      provider: "tipax",
    });

    const summary = await placeOrder(payload, {
      addressId: address.id,
      customer,
      expectedTotal: 200_000,
      shippingMethodId: method.id,
    });
    const order = await payload.findByID({ collection: "orders", depth: 0, id: summary.id, overrideAccess: true, });

    assert.equal(order.shippingAmount, 0);
    assert.equal(order.shippingMethodSnapshot.paymentMode, "pay-on-delivery");
    assert.equal(order.shippingMethodSnapshot.provider, "tipax");
  });

  test("with a 10% exclusive tax the order adds the tax to the total and stores the snapshot", async () => {
    const prior = await payload.findGlobal({ depth: 0, overrideAccess: true, slug: "store-settings", });
    const priorTax = {
      enabled: prior.tax?.enabled ?? false,
      pricesIncludeTax: prior.tax?.pricesIncludeTax ?? false,
      rateBasisPoints: prior.tax?.rateBasisPoints ?? 0,
    };

    await payload.updateGlobal({
      context: { skipRevalidate: true, },
      // A fresh test database has no store-settings row yet, and its store name is required.
      data: { storeName: prior.storeName || "فروشگاه آزمایشی", tax: { enabled: true, pricesIncludeTax: false, rateBasisPoints: 1_000, }, },
      overrideAccess: true,
      slug: "store-settings",
    });

    try {
      const { customer, } = await cartFixture(payload);
      const address = await createFixtureAddress(payload, customer);
      const method = await createFixtureShippingMethod(payload, { freeAbove: NEVER_FREE, price: 50_000, });

      const shown = await preview(payload, { addressId: address.id, customer, shippingMethodId: method.id, });
      const summary = await placeOrder(payload, {
        addressId: address.id,
        customer,
        expectedTotal: shown.finalAmount,
        shippingMethodId: method.id,
      });
      const order = await payload.findByID({ collection: "orders", depth: 0, id: summary.id, overrideAccess: true, });

      assert.deepEqual(
        { finalAmount: shown.finalAmount, taxAmount: shown.taxAmount, taxIncludedInPrices: shown.taxIncludedInPrices, },
        { finalAmount: 270_000, taxAmount: 20_000, taxIncludedInPrices: false, },
      );
      assert.deepEqual(
        { finalAmount: order.finalAmount, shippingAmount: order.shippingAmount, subtotal: order.subtotal, taxAmount: order.taxAmount, },
        { finalAmount: 270_000, shippingAmount: 50_000, subtotal: 200_000, taxAmount: 20_000, },
      );
      assert.deepEqual(
        { pricesIncludeTax: order.taxSnapshot?.pricesIncludeTax, rateBasisPoints: order.taxSnapshot?.rateBasisPoints, },
        { pricesIncludeTax: false, rateBasisPoints: 1_000, },
      );
    } finally {
      await payload.updateGlobal({
        context: { skipRevalidate: true, },
        data: { tax: priorTax, },
        overrideAccess: true,
        slug: "store-settings",
      });
    }
  });

  test("a preview without an address id selects the default address", async () => {
    const { customer, } = await cartFixture(payload);
    const defaultAddress = await createFixtureAddress(payload, customer, { isDefault: true, });
    const newer = await createFixtureAddress(payload, customer);

    const result = await preview(payload, { customer, });

    assert.equal(result.selectedAddressId, defaultAddress.id);
    assert.deepEqual(new Set(result.addresses.map(({ id, }) => id)), new Set([defaultAddress.id, newer.id]));
  });

  test("a preview for a customer without an address answers with empty lists and the cart totals", async () => {
    const { customer, } = await cartFixture(payload);

    const result = await preview(payload, { customer, });

    assert.deepEqual(
      {
        addresses: result.addresses,
        availableShippingMethods: result.availableShippingMethods,
        selectedAddressId: result.selectedAddressId,
        selectedShippingMethodId: result.selectedShippingMethodId,
        shippingAmount: result.shippingAmount,
        subtotal: result.subtotal,
      },
      {
        addresses: [],
        availableShippingMethods: [],
        selectedAddressId: null,
        selectedShippingMethodId: null,
        shippingAmount: 0,
        subtotal: 200_000,
      },
    );
  });
}
