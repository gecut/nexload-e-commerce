import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import type { Customer } from "../../generated/payload-types";

import {
  cartMergeAssertionHeaders,
  createFixtureCart,
  createFixtureCustomer,
  createFixtureVariant,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../test/commerce-fixtures";
import { integrationPayload } from "../../test/integration";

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
}
