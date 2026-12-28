import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, createLocalReq, initTransaction, killTransaction } from "payload";

import type { Customer } from "../../generated/payload-types";

import {
  cartMergeAssertionHeaders,
  createFixtureCart,
  createFixtureCustomer,
  createFixtureVariant,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;

async function mergeCarts(database: Payload, customer: Customer, anonymousSessionId: string) {
  const { cartHandlers } = await import("./cart.operations");
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.headers = await cartMergeAssertionHeaders(customer.id, anonymousSessionId);
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

  return cartHandlers.merge({
    errors: fixtureOperationErrors,
    input: { anonymousSessionId, customerId: customer.id, },
    operation,
    req,
  });
}

async function rawQuery<Row extends Record<string, unknown>>(database: Payload, query: unknown): Promise<Row[]> {
  const drizzle = (database.db as unknown as { drizzle: { execute(query: unknown): Promise<{ rows: Row[] }> } }).drizzle;

  return (await drizzle.execute(query)).rows;
}

/** Resolves once some session waits on a row lock. */
async function waitForBlockedLock(database: Payload): Promise<void> {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const rows = await rawQuery<{ waiting: number }>(database, sql`SELECT count(*)::int AS waiting FROM pg_locks WHERE NOT granted`);

    if ((rows[0]?.waiting ?? 0) > 0) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error("MERGE_NEVER_BLOCKED");
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a merge folds, moves and drops the guest lines and reports what it dropped", async () => {
    const shared = await createFixtureVariant(payload, { published: true, stockQuantity: 10, });
    const fresh = await createFixtureVariant(payload, { published: true, stockQuantity: 10, });
    const soldOut = await createFixtureVariant(payload, { published: true, stockQuantity: 0, });
    const customer = await createFixtureCustomer(payload);
    const anonymousSessionId = randomUUID();

    await createFixtureCart(payload, { customer, items: [{ quantity: 8, variant: shared, }], });
    await createFixtureCart(payload, {
      anonymousSessionId,
      items: [
        { quantity: 5, variant: shared, },
        { quantity: 2, variant: fresh, },
        { quantity: 2, variant: soldOut, },
      ],
    });

    const merged = await mergeCarts(payload, customer, anonymousSessionId);

    assert.deepEqual(
      merged.items.map((item) => ({ quantity: item.quantity, variantId: item.variant.id, })).sort((left, right) => Number(left.variantId) - Number(right.variantId)),
      [{ quantity: 10, variantId: shared.id, }, { quantity: 2, variantId: fresh.id, }],
    );
    assert.deepEqual(merged.skippedItems, [
      { reason: "quantity-reduced", title: "پیش‌فرض", variantId: shared.id, },
      { reason: "out-of-stock", title: "پیش‌فرض", variantId: soldOut.id, },
    ]);
  });

  test("a merge reports a dropped inactive line with its real title", async () => {
    const inactive = await createFixtureVariant(payload, { published: true, stockQuantity: 10, });
    const customer = await createFixtureCustomer(payload);
    const anonymousSessionId = randomUUID();

    await createFixtureCart(payload, { anonymousSessionId, items: [{ quantity: 2, variant: inactive, }], });
    // A published product cannot start without an active variant, so the variant is deactivated afterwards.
    await payload.update({ collection: "product-variants", context: { skipRevalidate: true, }, data: { active: false, }, id: inactive.id, overrideAccess: true, });

    const merged = await mergeCarts(payload, customer, anonymousSessionId);

    assert.deepEqual(merged.items, []);
    assert.deepEqual(merged.skippedItems, [{ reason: "inactive", title: "پیش‌فرض", variantId: inactive.id, }]);
  });

  test("a merge converts the guest cart and leaves no guest line behind", async () => {
    const variant = await createFixtureVariant(payload, { published: true, stockQuantity: 0, });
    const customer = await createFixtureCustomer(payload);
    const anonymousSessionId = randomUUID();
    const guestCart = await createFixtureCart(payload, { anonymousSessionId, items: [{ quantity: 2, variant, }], });

    await mergeCarts(payload, customer, anonymousSessionId);
    const storedCart = await payload.findByID({ collection: "carts", depth: 0, id: guestCart.id, overrideAccess: true, });
    const guestItems = await payload.find({
      collection: "cart-items",
      depth: 0,
      overrideAccess: true,
      where: { cart: { equals: guestCart.id, }, },
    });

    assert.equal(storedCart.status, "converted");
    assert.equal(guestItems.totalDocs, 0);
  });

  test("a second merge of the same guest cart changes nothing", async () => {
    const variant = await createFixtureVariant(payload, { published: true, stockQuantity: 10, });
    const customer = await createFixtureCustomer(payload);
    const anonymousSessionId = randomUUID();

    await createFixtureCart(payload, { anonymousSessionId, items: [{ quantity: 2, variant, }], });
    await mergeCarts(payload, customer, anonymousSessionId);
    const second = await mergeCarts(payload, customer, anonymousSessionId);

    assert.deepEqual(
      second.items.map((item) => ({ quantity: item.quantity, variantId: item.variant.id, })),
      [{ quantity: 2, variantId: variant.id, }],
    );
  });

  test("a merge whose customer cart is converted while it waits moves the guest lines into a fresh active cart", async () => {
    const owned = await createFixtureVariant(payload, { published: true, stockQuantity: 10, });
    const guestVariant = await createFixtureVariant(payload, { published: true, stockQuantity: 10, });
    const customer = await createFixtureCustomer(payload);
    const anonymousSessionId = randomUUID();
    const customerCart = await createFixtureCart(payload, { customer, items: [{ quantity: 1, variant: owned, }], });

    await createFixtureCart(payload, { anonymousSessionId, items: [{ quantity: 2, variant: guestVariant, }], });

    // A concurrent placeOrder holds the customer cart lock and converts the cart.
    const checkoutReq = await createLocalReq({ context: { skipRevalidate: true, }, }, payload);

    const { lockNewestCartForCustomer, postgresTransaction } = await import("@/shared/lib");

    await initTransaction(checkoutReq);
    let merging: ReturnType<typeof mergeCarts> | undefined;

    try {
      await lockNewestCartForCustomer(checkoutReq, customer.id);
      merging = mergeCarts(payload, customer, anonymousSessionId);
      merging.catch(() => {});
      await waitForBlockedLock(payload);
      await postgresTransaction(checkoutReq).execute(sql`UPDATE carts SET status = 'converted' WHERE id = ${customerCart.id}`);
      await commitTransaction(checkoutReq);
    } catch (error) {
      await killTransaction(checkoutReq);
      throw error;
    }

    const merged = await merging;
    const sourceItems = await payload.find({
      collection: "cart-items",
      depth: 0,
      overrideAccess: true,
      where: { cart: { equals: customerCart.id, }, },
    });

    assert.notEqual(merged.id, String(customerCart.id));
    assert.deepEqual(
      merged.items.map((item) => ({ quantity: item.quantity, variantId: item.variant.id, })),
      [{ quantity: 2, variantId: guestVariant.id, }],
    );
    assert.deepEqual(sourceItems.docs.map((item) => item.variant), [owned.id]);
  });

  test("a merge rolls back when one moved guest line fails to save", async () => {
    const variant = await createFixtureVariant(payload, { published: true, stockQuantity: 10, });
    const customer = await createFixtureCustomer(payload);
    const anonymousSessionId = randomUUID();
    const guestCart = await createFixtureCart(payload, { anonymousSessionId, items: [{ quantity: 2, variant, }], });

    // A stored fraction fails the integer validation when the move saves the line.
    await rawQuery(payload, sql`UPDATE cart_items SET quantity = 1.5 WHERE cart_id = ${guestCart.id}`);

    await assert.rejects(mergeCarts(payload, customer, anonymousSessionId));
    const storedCart = await payload.findByID({ collection: "carts", depth: 0, id: guestCart.id, overrideAccess: true, });
    const guestItems = await payload.find({
      collection: "cart-items",
      depth: 0,
      overrideAccess: true,
      where: { cart: { equals: guestCart.id, }, },
    });

    assert.equal(storedCart.status, "active");
    assert.equal(guestItems.totalDocs, 1);
  });

  test("a cart costs the sale price inside its window, and the tier price when that is lower", async () => {
    const { resolveCartPricing } = await import("./_pricing.service");
    const [from, until] = [new Date("2026-12-27T12:00:00.000Z"), new Date("2026-12-27T14:00:00.000Z")];
    const variant = await createFixtureVariant(payload, {
      published: true,
      stockQuantity: 50,
      variant: {
        pricingTiers: [{ discountBasisPoints: 1_000, minimumQuantity: 2, }, { discountBasisPoints: 3_000, minimumQuantity: 10, }],
        price: 100_000,
        saleFrom: from.toISOString(),
        salePrice: 90_000,
        saleUntil: until.toISOString(),
      },
    });
    const customer = await createFixtureCustomer(payload);
    const priceOf = async (quantity: number, now: Date) => {
      const cart = await createFixtureCart(payload, { customer, items: [{ quantity, variant, }], });
      const req = await createLocalReq({}, payload);

      // The principal of the shop: the sale fields are hidden from a request without a user.
      req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];
      const { projection: { items: [line], subtotal, }, } = await resolveCartPricing(req, cart, now);

      return [line?.pricingSource, line?.unitPrice, line?.savingsAmount, subtotal];
    };

    assert.deepEqual(await priceOf(1, new Date(from.getTime() - 1)), ["base", 100_000, 0, 100_000]);
    // The sale wins the tie with the step of two pieces.
    assert.deepEqual(await priceOf(2, from), ["sale", 90_000, 20_000, 180_000]);
    assert.deepEqual(await priceOf(10, from), ["tier", 70_000, 300_000, 700_000]);
    assert.deepEqual(await priceOf(2, until), ["tier", 90_000, 20_000, 180_000]);
    assert.deepEqual(await priceOf(1, until), ["base", 100_000, 0, 100_000]);
  });

  test("a cart line names its next quantity step only while the stock reaches it", async () => {
    const { resolveCartPricing } = await import("./_pricing.service");
    const customer = await createFixtureCustomer(payload);
    const nextStepOf = async (stockQuantity: number) => {
      const variant = await createFixtureVariant(payload, {
        published: true,
        stockQuantity,
        variant: { pricingTiers: [{ discountBasisPoints: 1_000, minimumQuantity: 12, }], price: 100_000, },
      });
      const cart = await createFixtureCart(payload, { customer, items: [{ quantity: 1, variant, }], });
      const req = await createLocalReq({}, payload);

      req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];

      return (await resolveCartPricing(req, cart, new Date())).projection.items[0]?.nextTier;
    };

    assert.deepEqual(await nextStepOf(12), { discountBasisPoints: 1_000, minimumQuantity: 12, });
    assert.equal(await nextStepOf(11), null);
  });
}
