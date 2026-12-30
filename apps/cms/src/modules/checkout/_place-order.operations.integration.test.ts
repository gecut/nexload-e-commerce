import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { commitTransaction, createLocalReq, killTransaction } from "payload";

import type { Customer } from "../../generated/payload-types";

import {
  createFixtureAddress,
  createFixtureCart,
  createFixtureCustomer,
  createFixtureShippingMethod,
  createFixtureVariant,
  customerAssertionHeaders,
  fixturePlaceOrderErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";
import { isVariantFree, openTransaction, untilLockWait } from "../../../test/lock-fixtures";

const payload = await integrationPayload();

const operation = undefined as never;

async function serviceReq(database: Payload, customerId: number): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.headers = await customerAssertionHeaders(customerId);
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return req;
}

async function checkoutFixture(
  database: Payload,
  fields: Parameters<typeof createFixtureVariant>[1]["variant"] = {},
  method: Parameters<typeof createFixtureShippingMethod>[1] = {},
) {
  const variant = await createFixtureVariant(database, { published: true, stockQuantity: 5, variant: fields, });
  const customer = await createFixtureCustomer(database);
  const address = await createFixtureAddress(database, customer);
  const shipping = await createFixtureShippingMethod(database, method);

  await createFixtureCart(database, { customer, items: [{ quantity: 2, variant, }], });

  return { address, customer, shipping, variant, };
}

/** Two pieces of 100,000 Toman and 50,000 Toman of shipping. */
const FULL_TOTAL = 250_000;

type PlaceOrderInput = {
  addressId: number;
  customer: Pick<Customer, "id">;
  discountCode?: string;
  expectedTotal?: number;
  idempotencyKey: string;
  shippingMethodId: number;
};

async function placeOrder(database: Payload, input: PlaceOrderInput, now = new Date()) {
  const { placeOrderAt } = await import("./_place-order.operations");

  return placeOrderAt({
    errors: fixturePlaceOrderErrors,
    input: {
      addressId: input.addressId,
      customerId: input.customer.id,
      ...(input.discountCode === undefined ? {} : { discountCode: input.discountCode, }),
      expectedTotal: input.expectedTotal ?? FULL_TOTAL,
      idempotencyKey: input.idempotencyKey,
      shippingMethodId: input.shippingMethodId,
    },
    operation,
    req: await serviceReq(database, input.customer.id),
  }, now);
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;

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

  test("an order takes the stock of its models in id order, whatever the order of the cart is", async () => {
    const { adjustStock } = await import("@/modules/catalog");

    for (const isLowFirst of [true, false]) {
      const low = await createFixtureVariant(payload, { published: true, stockQuantity: 5, });
      const high = await createFixtureVariant(payload, { published: true, stockQuantity: 5, });
      const customer = await createFixtureCustomer(payload);
      const address = await createFixtureAddress(payload, customer);
      const shipping = await createFixtureShippingMethod(payload);

      await createFixtureCart(payload, {
        customer,
        items: (isLowFirst ? [low, high] : [high, low]).map((variant) => ({ quantity: 1, variant, })),
      });
      const holder = await openTransaction(payload);

      try {
        await adjustStock(holder, {
          actor: { id: null, type: "system", },
          delta: 1,
          reason: "correction",
          variantId: low.id,
        });
        const placed = placeOrder(payload, { addressId: address.id, customer, idempotencyKey: randomUUID(), shippingMethodId: shipping.id, });

        await untilLockWait(payload, "product_variants");
        const isHighFree = await isVariantFree(payload, high.id);

        await commitTransaction(holder);
        await placed;
        assert.equal(isHighFree, true, `the lower id first in the cart: ${isLowFirst}`);
      } finally {
        await killTransaction(holder);
      }
    }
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

  const START = new Date("2026-12-27T12:00:00.000Z");
  const END = new Date("2026-12-27T14:00:00.000Z");
  const sale = { saleFrom: START.toISOString(), salePrice: 70_000, saleUntil: END.toISOString(), };
  const SALE_TOTAL = 190_000;

  async function ordersOf(customer: Pick<Customer, "id">) {
    return (await database.find({
      collection: "orders",
      depth: 0,
      overrideAccess: true,
      where: { customer: { equals: customer.id, }, },
    })).docs;
  }

  /** A refused order leaves the cart open and the stock of `checkoutFixture` whole. */
  async function assertNothingPlaced(customer: Pick<Customer, "id">, variantId: number) {
    const [cart] = (await database.find({
      collection: "carts",
      depth: 0,
      overrideAccess: true,
      where: { customer: { equals: customer.id, }, },
    })).docs;
    const stored = await database.findByID({ collection: "product-variants", depth: 0, id: variantId, overrideAccess: true, });

    assert.deepEqual([(await ordersOf(customer)).length, cart?.status, stored.stockQuantity], [0, "active", 5]);
  }

  test("an order exactly after a boundary needs the total of that moment, and a refused one leaves nothing", async () => {
    const { address, customer, shipping, variant, } = await checkoutFixture(payload, sale);
    const place = (now: Date, expectedTotal: number) => placeOrder(payload, {
      addressId: address.id,
      customer,
      expectedTotal,
      idempotencyKey: randomUUID(),
      shippingMethodId: shipping.id,
    }, now);
    const refused = { code: "PRICE_CHANGED", status: 409, };

    await assert.rejects(place(new Date(START.getTime() - 1), SALE_TOTAL), refused);
    // The customer hears it also when the order became cheaper.
    await assert.rejects(place(START, FULL_TOTAL), refused);
    await assert.rejects(place(END, SALE_TOTAL), refused);

    await assertNothingPlaced(customer, variant.id);
    await place(END, FULL_TOTAL);
    assert.deepEqual((await ordersOf(customer)).map(({ finalAmount }) => finalAmount), [FULL_TOTAL]);
  });

  test("a sale that starts and takes the cart below the least amount of its code answers a changed price", async () => {
    const { address, customer, shipping, variant, } = await checkoutFixture(payload, sale);
    const discount = await database.create({
      collection: "discounts",
      data: {
        active: true,
        code: `fixture-${randomUUID()}`,
        endsAt: "2026-12-30T00:00:00.000Z",
        fixedAmount: 10_000,
        kind: "fixed",
        minSubtotal: 180_000,
        scope: "all",
        startsAt: "2026-12-25T00:00:00.000Z",
      },
      overrideAccess: true,
    });
    const input = {
      addressId: address.id,
      customer,
      discountCode: discount.code,
      expectedTotal: FULL_TOTAL - 10_000,
      idempotencyKey: randomUUID(),
      shippingMethodId: shipping.id,
    };

    await assert.rejects(placeOrder(payload, input, START), { code: "PRICE_CHANGED", status: 409, });
    await assertNothingPlaced(customer, variant.id);
    // The same order was good until then.
    await placeOrder(payload, input, new Date(START.getTime() - 1));
    assert.equal((await ordersOf(customer)).length, 1);
  });

  test("a sale that starts and takes the cart below the least amount of its shipping method answers a changed price", async () => {
    const { address, customer, shipping, variant, } = await checkoutFixture(payload, sale, { minimumOrderAmount: 180_000, });
    const input = { addressId: address.id, customer, idempotencyKey: randomUUID(), shippingMethodId: shipping.id, };

    await assert.rejects(placeOrder(payload, input, START), { code: "PRICE_CHANGED", status: 409, });
    await assertNothingPlaced(customer, variant.id);
    await placeOrder(payload, input, new Date(START.getTime() - 1));
    assert.equal((await ordersOf(customer)).length, 1);
  });

  test("an order inside the window records the sale, and its replay after the window answers the same order", async () => {
    const { address, customer, shipping, } = await checkoutFixture(payload, {
      ...sale,
      pricingTiers: [{ discountBasisPoints: 1_000, minimumQuantity: 2, }],
    });
    const input = {
      addressId: address.id,
      customer,
      expectedTotal: SALE_TOTAL,
      idempotencyKey: randomUUID(),
      shippingMethodId: shipping.id,
    };
    const placed = await placeOrder(payload, input, new Date(END.getTime() - 1));
    const [item] = (await database.find({
      collection: "order-items",
      depth: 0,
      overrideAccess: true,
      where: { order: { equals: placed.id, }, },
    })).docs;

    assert.deepEqual(item?.pricingSnapshot, {
      baseUnitPrice: 100_000,
      discountBasisPoints: null,
      effectiveUnitPrice: 70_000,
      minimumQuantity: null,
      source: "sale",
    });
    assert.deepEqual([item.unitPrice, item.lineTotal], [70_000, 140_000]);

    const sameKey = await placeOrder(payload, input, END);
    // The cart became this order, so another key for the same choices answers it too.
    const otherKey = await placeOrder(payload, { ...input, idempotencyKey: randomUUID(), }, END);

    assert.deepEqual([sameKey.id, otherKey.id], [placed.id, placed.id]);
    assert.equal((await ordersOf(customer)).length, 1);
  });

  test("a cart that became an order answers no other choice with it: the customer would pay for what they did not confirm", async () => {
    const { address, customer, shipping, } = await checkoutFixture(payload);
    const otherAddress = await createFixtureAddress(payload, customer);
    const otherShipping = await createFixtureShippingMethod(payload);
    const input = { addressId: address.id, customer, shippingMethodId: shipping.id, };

    await database.update({
      collection: "addresses",
      data: { addressLine: "خیابان دیگر", },
      id: otherAddress.id,
      overrideAccess: true,
    });
    const placed = await placeOrder(payload, { ...input, idempotencyKey: randomUUID(), });
    const again = (change: Partial<PlaceOrderInput>) => placeOrder(payload, { ...input, ...change, idempotencyKey: randomUUID(), });
    const refused = { code: "CONFLICT", status: 409, };

    await assert.rejects(again({ addressId: otherAddress.id, }), refused);
    await assert.rejects(again({ shippingMethodId: otherShipping.id, }), refused);
    await assert.rejects(again({ expectedTotal: FULL_TOTAL - 1, }), refused);
    assert.equal((await again({})).id, placed.id);
    assert.equal((await ordersOf(customer)).length, 1);
  });
}
