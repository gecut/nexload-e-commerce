import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import {
  createFixtureCustomer,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
  fixtureStaffUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const operation = undefined as never;
const requestURL = "http://localhost:3000/api/commerce/wishlist/list";
const notFound = { code: "NOT_FOUND", status: 404, };
const FIXTURE_CONTEXT = { skipRevalidate: true, } as const;

/** A literal 1×1 transparent PNG. */
const ONE_PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

async function customerReq(database: Payload, customerId: number): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  req.headers = await customerAssertionHeaders(customerId);
  req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];
  (req as { url?: string }).url = requestURL;

  return req;
}

function productId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

async function publishedProductId(database: Payload): Promise<number> {
  const variant = await createFixtureVariant(database, { published: true, stockQuantity: 3, });

  return productId(variant.product);
}

async function attachPrimaryImage(database: Payload, product: number): Promise<void> {
  const media = await database.create({
    collection: "media",
    context: FIXTURE_CONTEXT,
    data: { alt: "تصویر آزمایشی", },
    file: {
      data: ONE_PIXEL_PNG,
      mimetype: "image/png",
      name: `fixture-${randomUUID()}.png`,
      size: ONE_PIXEL_PNG.length,
    },
    overrideAccess: true,
  });

  await database.create({
    collection: "product-media",
    context: FIXTURE_CONTEXT,
    data: { isPrimary: true, media: media.id, product, sortOrder: 0, },
    overrideAccess: true,
    user: fixtureStaffUser("admin") as unknown as PayloadRequest["user"],
  });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database = payload;
  const { wishlistHandlers } = await import("./item.operations");

  async function change(kind: "add" | "remove", customerId: number, product: number) {
    return wishlistHandlers[kind]({
      errors: fixtureOperationErrors,
      input: { customerId, productId: product, },
      operation,
      req: await customerReq(database, customerId),
    });
  }

  test("a wished product with a primary image lists its image URL", async () => {
    const customer = await createFixtureCustomer(payload);
    const product = await publishedProductId(payload);

    await attachPrimaryImage(payload, product);
    assert.deepEqual(await change("add", customer.id, product), { productIds: [product], });

    const cards = await wishlistHandlers.list({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, },
      operation,
      req: await customerReq(payload, customer.id),
    });

    const card = cards.at(0);

    assert.equal(cards.length, 1);
    assert.equal(card?.id, product);
    assert.match(card.image?.url ?? "", /^http:\/\/localhost:3000\/media\/fixture-.+\.webp$/u);
  });

  test("the list shows the price of a running sale", async () => {
    const hour = 60 * 60_000;
    const customer = await createFixtureCustomer(payload);
    const variant = await createFixtureVariant(payload, {
      published: true,
      stockQuantity: 1,
      variant: {
        price: 100_000,
        saleFrom: new Date(Date.now() - hour).toISOString(),
        salePrice: 75_000,
        saleUntil: new Date(Date.now() + 2 * hour).toISOString(),
      },
    });

    await change("add", customer.id, productId(variant.product));
    const [card] = await wishlistHandlers.list({
      errors: fixtureOperationErrors,
      input: { customerId: customer.id, },
      operation,
      req: await customerReq(payload, customer.id),
    });

    assert.deepEqual(
      [card?.prices.minimumPrice, card?.prices.basePrice, card?.prices.discountPercent],
      [75_000, 100_000, 25],
    );
  });

  test("adding an unknown product answers 404", async () => {
    const customer = await createFixtureCustomer(payload);

    await assert.rejects(change("add", customer.id, 2_000_000_000), notFound);
  });

  test("adding a draft product answers 404", async () => {
    const customer = await createFixtureCustomer(payload);
    const variant = await createFixtureVariant(payload, { stockQuantity: 3, });

    await assert.rejects(change("add", customer.id, productId(variant.product)), notFound);
  });

  test("removing the link of a product retired later succeeds", async () => {
    const customer = await createFixtureCustomer(payload);
    const product = await publishedProductId(payload);

    assert.deepEqual(await change("add", customer.id, product), { productIds: [product], });
    await payload.update({
      collection: "products",
      context: FIXTURE_CONTEXT,
      data: { status: "retired", },
      id: product,
      overrideAccess: true,
    });

    assert.deepEqual(await change("remove", customer.id, product), { productIds: [], });
  });

  test("adding a product twice keeps it, and the answer names the whole list, the newest first", async () => {
    const customer = await createFixtureCustomer(payload);
    const [first, second] = [await publishedProductId(payload), await publishedProductId(payload)];

    await change("add", customer.id, first);
    await change("add", customer.id, second);

    assert.deepEqual(await change("add", customer.id, first), { productIds: [second, first], });
  });

  test("two adds of one product at the same moment both succeed", async () => {
    const customer = await createFixtureCustomer(payload);
    const product = await publishedProductId(payload);
    const answers = await Promise.all([1, 2, 3, 4].map(() => change("add", customer.id, product)));

    assert.deepEqual(answers, Array(4).fill({ productIds: [product], }));
  });

  test("removing a product that is not on the list leaves the list and the lists of others alone", async () => {
    const [owner, other] = [await createFixtureCustomer(payload), await createFixtureCustomer(payload)];
    const [kept, never] = [await publishedProductId(payload), await publishedProductId(payload)];

    await change("add", owner.id, kept);
    await change("add", other.id, never);

    assert.deepEqual(await change("remove", owner.id, never), { productIds: [kept], });
    assert.deepEqual(await change("remove", owner.id, never), { productIds: [kept], });
    assert.deepEqual(await change("remove", other.id, kept), { productIds: [never], });
  });
}
