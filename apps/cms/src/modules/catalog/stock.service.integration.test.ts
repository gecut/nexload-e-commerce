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
import { isVariantFree, openTransaction, untilLockWait } from "../../../test/lock-fixtures";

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

  test("a stock change enqueues a search sync that a rollback takes back", async () => {
    const { adjustStock } = await import("./stock.service");
    const { relationId } = await import("@/shared/lib");
    const variant = await createFixtureVariant(payload, { stockQuantity: 1, });
    const rows = async () => (await payload.count({
      collection: "outbox-events",
      overrideAccess: true,
      where: {
        aggregateId: { equals: String(relationId(variant.product)), },
        type: { equals: "search.product.sync", },
      },
    })).totalDocs;
    const before = await rows();
    const sell = (req: PayloadRequest) => adjustStock(req, {
      actor: systemActor,
      delta: -1,
      reason: "order-placed",
      variantId: variant.id,
    });

    await assert.rejects(inTransaction(payload, async (req) => {
      await sell(req);
      throw new Error("later step failed");
    }), { message: "later step failed", });
    assert.equal(await rows(), before);
    await inTransaction(payload, sell);
    assert.equal(await rows(), before + 1);
  });

  test("a sale that takes the stock to the alert level queues one alert; the sales before and after it queue none", async () => {
    const { adjustStock } = await import("./stock.service");
    const policy = await payload.findGlobal({ overrideAccess: true, slug: "commerce-policy", });
    const level = policy.inventory?.lowStockThreshold ?? 5;
    const variant = await createFixtureVariant(payload, { stockQuantity: level + 3, });
    const change = (delta: number) => inTransaction(payload, (req) => adjustStock(req, {
      actor: systemActor,
      delta,
      reason: delta < 0 ? "order-placed" : "order-cancelled",
      variantId: variant.id,
    }));
    const alerts = async () => (await payload.find({
      collection: "outbox-events",
      overrideAccess: true,
      where: { aggregateId: { equals: String(variant.id), }, type: { equals: "inventory.low-stock", }, },
    })).docs.map((event) => event.payload);

    await change(-2);
    assert.deepEqual(await alerts(), []);
    await change(-1);
    assert.deepEqual(await alerts(), [{ quantity: level, variantId: variant.id, }]);
    await change(-1);
    await change(1);
    assert.equal((await alerts()).length, 1);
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

  test("releasing an order takes its models in id order, whatever the order of its lines is", async () => {
    const { adjustStock, releaseOrderStock } = await import("./stock.service");
    const low = await createFixtureVariant(payload, { stockQuantity: 1, });
    const high = await createFixtureVariant(payload, { stockQuantity: 1, });
    const order = await createFixtureOrder(payload, {
      customer: await createFixtureCustomer(payload),
      items: [{ quantity: 1, variant: high, }, { quantity: 1, variant: low, }],
    });
    const holder = await openTransaction(payload);

    try {
      await adjustStock(holder, { actor: systemActor, delta: 1, reason: "correction", variantId: low.id, });
      const released = inTransaction(payload, (req) => releaseOrderStock(req, {
        actor: systemActor,
        orderId: order.id,
        reason: "order-expired",
      }));

      await untilLockWait(payload, "product_variants");
      const isHighFree = await isVariantFree(payload, high.id);

      await commitTransaction(holder);
      await released;
      assert.equal(isHighFree, true);
    } finally {
      await killTransaction(holder);
    }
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
