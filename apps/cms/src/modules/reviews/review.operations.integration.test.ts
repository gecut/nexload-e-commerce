import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { createLocalReq } from "payload";

import type { Review, Staff } from "../../generated/payload-types";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixtureStaff,
  createFixtureVariant,
  customerAssertionHeaders,
  fixtureOperationErrors,
  fixtureServiceUser,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const context = { skipRevalidate: true, } as const;
const operation = undefined as never;

function productIdOf(product: number | { id: number }): number {
  return typeof product === "number" ? product : product.id;
}

async function aggregateOf(database: Payload, productId: number) {
  const product = await database.findByID({ collection: "products", depth: 0, id: productId, overrideAccess: true, });

  return { ratingSum: product.ratingSum, reviewCount: product.reviewCount, };
}

/** A pending review written as the service caller writes it, for a fresh product. */
async function pendingReview(database: Payload, rating: number): Promise<{ productId: number; review: Review }> {
  const variant = await createFixtureVariant(database, { stockQuantity: 1, });
  const customer = await createFixtureCustomer(database);
  const productId = productIdOf(variant.product);
  const review = await database.create({
    collection: "reviews",
    context,
    data: { body: "دیدگاه آزمایشی", customer: customer.id, orderItem: null, product: productId, rating, },
    overrideAccess: true,
  });

  return { productId, review, };
}

/** A status edit as the admin panel sends it: a staff user, field access on. */
function moderateInPanel(database: Payload, staff: Staff, reviewId: number, status: "approved" | "rejected") {
  return database.update({
    collection: "reviews",
    context,
    data: { status, },
    id: reviewId,
    overrideAccess: false,
    user: { ...staff, collection: "staff", },
  });
}

/** An approved review of `productId`, written by a fresh customer and approved in the panel. */
async function approvedReview(database: Payload, staff: Staff, productId: number, rating: number) {
  const customer = await createFixtureCustomer(database);
  const review = await database.create({
    collection: "reviews",
    context,
    data: { body: "دیدگاه آزمایشی", customer: customer.id, orderItem: null, product: productId, rating, },
    overrideAccess: true,
  });

  await moderateInPanel(database, staff, review.id, "approved");
}

/** `listForProduct` as apps/api calls it: the service user; `anonymous` reads it as a storefront visitor. */
async function listForProduct(database: Payload, productId: number, caller: "anonymous" | "service" = "service") {
  const { reviewHandlers } = await import("./review.operations");
  const req = await createLocalReq({ context, }, database);

  req.user = caller === "service" ? fixtureServiceUser() as unknown as PayloadRequest["user"] : null;

  return reviewHandlers.listForProduct({
    errors: fixtureOperationErrors,
    input: { page: 1, pageSize: 10, productId, },
    operation,
    req,
  });
}

/** `moderate` as the buttons of the panel call it: the caller stands on the request. */
async function moderate(database: Payload, user: unknown, reviewId: number) {
  const { reviewHandlers } = await import("./review.operations");
  const req = await createLocalReq({ context, }, database);

  req.user = user as PayloadRequest["user"];

  return reviewHandlers.moderate({
    errors: fixtureOperationErrors,
    input: { reviewId, status: "approved", },
    operation,
    req,
  });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a staff panel approval of a pending review adds it to the product aggregate", async () => {
    const staff = await createFixtureStaff(payload, "admin");
    const { productId, review } = await pendingReview(payload, 4);

    assert.equal(review.status, "pending");
    assert.equal(review.verifiedPurchase, false);
    assert.deepEqual(await aggregateOf(payload, productId), { ratingSum: 0, reviewCount: 0, });

    await moderateInPanel(payload, staff, review.id, "approved");

    assert.deepEqual(await aggregateOf(payload, productId), { ratingSum: 4, reviewCount: 1, });
  });

  test("moderate records the person and the time", async () => {
    const staff = await createFixtureStaff(payload, "employee");
    const { productId, review } = await pendingReview(payload, 4);
    const result = await moderate(payload, { ...staff, collection: "staff", }, review.id);
    const stored = await payload.findByID({ collection: "reviews", depth: 0, id: review.id, overrideAccess: true, });
    const age = Date.now() - new Date(stored.moderatedAt ?? 0).getTime();

    assert.deepEqual(result, { reviewId: review.id, status: "approved", });
    assert.equal(stored.status, "approved");
    assert.equal(stored.moderatedBy, staff.id);
    assert.ok(age >= 0 && age < 60_000, `${age} ms`);
    assert.deepEqual(await aggregateOf(payload, productId), { ratingSum: 4, reviewCount: 1, });
  });

  test("the person who decided has a name where the panel asks for the title alone", async () => {
    const staff = await createFixtureStaff(payload, "employee");
    const found = await payload.findByID({
      collection: "staff",
      depth: 0,
      id: staff.id,
      overrideAccess: true,
      select: { fullName: true, },
    });

    assert.equal(found.fullName, "کارمند آزمایشی");
  });

  test("moderate refuses a service, because no person decides then", async () => {
    const { review } = await pendingReview(payload, 4);

    await assert.rejects(moderate(payload, fixtureServiceUser(), review.id), { code: "FORBIDDEN", });
    const stored = await payload.findByID({ collection: "reviews", depth: 0, id: review.id, overrideAccess: true, });

    assert.equal(stored.status, "pending");
  });

  test("rejecting an approved review removes it from the product aggregate", async () => {
    const staff = await createFixtureStaff(payload, "admin");
    const { productId, review } = await pendingReview(payload, 3);

    await moderateInPanel(payload, staff, review.id, "approved");
    assert.deepEqual(await aggregateOf(payload, productId), { ratingSum: 3, reviewCount: 1, });

    await moderateInPanel(payload, staff, review.id, "rejected");

    assert.deepEqual(await aggregateOf(payload, productId), { ratingSum: 0, reviewCount: 0, });
  });

  test("approving an approved review twice changes the aggregate once", async () => {
    const staff = await createFixtureStaff(payload, "admin");
    const { productId, review } = await pendingReview(payload, 5);

    await moderateInPanel(payload, staff, review.id, "approved");
    await moderateInPanel(payload, staff, review.id, "approved");

    assert.deepEqual(await aggregateOf(payload, productId), { ratingSum: 5, reviewCount: 1, });
  });

  test("a staff panel edit cannot change the rating of a review", async () => {
    const staff = await createFixtureStaff(payload, "admin");
    const { productId, review } = await pendingReview(payload, 2);

    await moderateInPanel(payload, staff, review.id, "approved");
    const edited = await payload.update({
      collection: "reviews",
      context,
      data: { rating: 5, },
      id: review.id,
      overrideAccess: false,
      user: { ...staff, collection: "staff", },
    });

    assert.equal(edited.rating, 2);
    assert.deepEqual(await aggregateOf(payload, productId), { ratingSum: 2, reviewCount: 1, });
  });

  test("submit without approval and without a purchase stores an approved, unverified review in the aggregate", async () => {
    const { reviewHandlers } = await import("./review.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 1, });
    const customer = await createFixtureCustomer(payload);
    const productId = productIdOf(variant.product);
    const previous = await payload.findGlobal({ depth: 0, overrideAccess: true, slug: "commerce-policy", });

    await payload.updateGlobal({
      context,
      data: { reviews: { ...previous.reviews, approvalRequired: false, buyersOnly: false, }, },
      overrideAccess: true,
      slug: "commerce-policy",
    });
    try {
      const req: PayloadRequest = await createLocalReq({ context, }, payload);

      req.headers = await customerAssertionHeaders(customer.id);
      req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];
      const submitted = await reviewHandlers.submit({
        errors: fixtureOperationErrors,
        input: { body: "دیدگاه بدون خرید", customer: customer.id, product: productId, rating: 4, },
        operation,
        req,
      });
      const stored = await payload.findByID({ collection: "reviews", depth: 0, id: submitted.id, overrideAccess: true, });

      assert.equal(submitted.verifiedPurchase, false);
      assert.equal(stored.status, "approved");
      assert.equal(stored.orderItem ?? null, null);
      assert.deepEqual(await aggregateOf(payload, productId), { ratingSum: 4, reviewCount: 1, });
    } finally {
      await payload.updateGlobal({
        context,
        data: { reviews: previous.reviews, },
        overrideAccess: true,
        slug: "commerce-policy",
      });
    }
  });

  test("submit with buyers only and approval keeps a paid buyer's review pending and verified", async () => {
    const { reviewHandlers } = await import("./review.operations");
    const variant = await createFixtureVariant(payload, { stockQuantity: 1, });
    const customer = await createFixtureCustomer(payload);
    const productId = productIdOf(variant.product);

    await createFixtureOrder(payload, { customer, items: [{ quantity: 1, variant, }], status: "paid", });
    const req: PayloadRequest = await createLocalReq({ context, }, payload);

    req.headers = await customerAssertionHeaders(customer.id);
    req.user = fixtureServiceUser() as unknown as PayloadRequest["user"];
    const submitted = await reviewHandlers.submit({
      errors: fixtureOperationErrors,
      input: { body: "دیدگاه خریدار", customer: customer.id, product: productId, rating: 5, },
      operation,
      req,
    });
    const stored = await payload.findByID({ collection: "reviews", depth: 0, id: submitted.id, overrideAccess: true, });

    assert.equal(submitted.verifiedPurchase, true);
    assert.equal(stored.status, "pending");
    assert.deepEqual(await aggregateOf(payload, productId), { ratingSum: 0, reviewCount: 0, });
  });

  test("listForProduct gives the rating of a published product from its approved reviews", async () => {
    const staff = await createFixtureStaff(payload, "admin");
    const productId = productIdOf((await createFixtureVariant(payload, { published: true, stockQuantity: 1, })).product);

    await approvedReview(payload, staff, productId, 4);
    await approvedReview(payload, staff, productId, 5);
    await approvedReview(payload, staff, productId, 5);

    const list = await listForProduct(payload, productId);

    assert.equal(list.items.length, 3);
    assert.deepEqual(list.rating, { average: 4.7, count: 3, });
  });

  test("listForProduct gives an anonymous caller the approved reviews with their display names", async () => {
    const staff = await createFixtureStaff(payload, "admin");
    const productId = productIdOf((await createFixtureVariant(payload, { published: true, stockQuantity: 1, })).product);

    await approvedReview(payload, staff, productId, 4);
    await payload.create({
      collection: "reviews",
      context,
      data: { body: "دیدگاه در انتظار", customer: (await createFixtureCustomer(payload)).id, orderItem: null, product: productId, rating: 2, },
      overrideAccess: true,
    });

    const list = await listForProduct(payload, productId, "anonymous");

    assert.equal(list.totalItems, 1);
    assert.equal(list.items.length, 1);
    const [item] = list.items;

    assert.ok(item);
    assert.deepEqual(Object.keys(item.reviewer).sort(), ["displayName", "id"]);
    assert.equal(item.reviewer.displayName, "مشتری آزمایشی");
  });

  test("listForProduct gives no rating for a draft product, even with approved reviews", async () => {
    const staff = await createFixtureStaff(payload, "admin");
    const productId = productIdOf((await createFixtureVariant(payload, { stockQuantity: 1, })).product);

    await approvedReview(payload, staff, productId, 4);

    assert.deepEqual(await aggregateOf(payload, productId), { ratingSum: 4, reviewCount: 1, });
    assert.equal((await listForProduct(payload, productId)).rating, null);
  });

  test("listForProduct gives no rating for an unknown product", async () => {
    const list = await listForProduct(payload, 2_000_000_000);

    assert.equal(list.rating, null);
    assert.equal(list.totalItems, 0);
  });
}
