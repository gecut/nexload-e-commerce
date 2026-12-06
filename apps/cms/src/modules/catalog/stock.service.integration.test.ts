import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { commitTransaction, createLocalReq, initTransaction, killTransaction } from "payload";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixtureVariant,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const systemActor = { id: null, type: "system", } as const;

async function inTransaction(
  database: Payload,
  work: (req: PayloadRequest) => Promise<void>,
): Promise<void> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);
  await initTransaction(req);
  try {
    await work(req);
    await commitTransaction(req);
  } catch (error) {
    await killTransaction(req);
    throw error;
  }
}

async function storedStock(database: Payload, variantId: number): Promise<number | null | undefined> {
  const variant = await database.findByID({
    collection: "product-variants",
    depth: 0,
    id: variantId,
    overrideAccess: true,
  });

  return variant.stockQuantity;
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("two parallel decrements of the last unit: one succeeds, one is refused, stock is 0", async () => {
    const { adjustStock } = await import("./stock.service");
    const variant = await createFixtureVariant(payload, { stockQuantity: 1, });

    const results = await Promise.allSettled(
      Array.from({ length: 2, }, () => inTransaction(payload, (req) => adjustStock(req, {
        actor: systemActor,
        delta: -1,
        reason: "order-placed",
        variantId: variant.id,
      }))),
    );
    const rejected = results.filter((result) => result.status === "rejected");

    assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal(rejected.length, 1);
    assert.equal((rejected[0] as PromiseRejectedResult).reason.message, "INSUFFICIENT_STOCK");
    assert.equal(await storedStock(payload, variant.id), 0);
  });

  test("a decrement on an inactive variant is refused", async () => {
    const { adjustStock } = await import("./stock.service");
    const variant = await createFixtureVariant(payload, { active: false, stockQuantity: 5, });

    await assert.rejects(
      inTransaction(payload, (req) => adjustStock(req, {
        actor: systemActor,
        delta: -1,
        reason: "order-placed",
        variantId: variant.id,
      })),
      { message: "INSUFFICIENT_STOCK", },
    );
  });

  test("releasing an order restores both item quantities and sets stockReleasedAt", async () => {
    const { releaseOrderStock } = await import("./stock.service");
    const first = await createFixtureVariant(payload, { stockQuantity: 3, });
    const second = await createFixtureVariant(payload, { stockQuantity: 0, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, {
      customer,
      items: [{ quantity: 2, variant: first, }, { quantity: 4, variant: second, }],
    });

    await inTransaction(payload, (req) => releaseOrderStock(req, {
      actor: systemActor,
      orderId: order.id,
      reason: "order-expired",
    }));
    const released = await payload.findByID({
      collection: "orders",
      depth: 0,
      id: order.id,
      overrideAccess: true,
    });

    assert.equal(await storedStock(payload, first.id), 5);
    assert.equal(await storedStock(payload, second.id), 4);
    assert.equal(typeof released.stockReleasedAt, "string");
  });

  test("a second release of the same order is refused", async () => {
    const { releaseOrderStock } = await import("./stock.service");
    const variant = await createFixtureVariant(payload, { stockQuantity: 0, });
    const customer = await createFixtureCustomer(payload);
    const order = await createFixtureOrder(payload, {
      customer,
      items: [{ quantity: 1, variant, }],
    });
    const release = (req: PayloadRequest) => releaseOrderStock(req, {
      actor: systemActor,
      orderId: order.id,
      reason: "order-cancelled",
    });

    await inTransaction(payload, release);

    await assert.rejects(inTransaction(payload, release), { message: "STOCK_ALREADY_RELEASED", });
    assert.equal(await storedStock(payload, variant.id), 1);
  });
}
