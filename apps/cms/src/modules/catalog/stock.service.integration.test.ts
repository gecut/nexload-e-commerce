import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";

import { commitTransaction, createLocalReq, initTransaction, killTransaction } from "payload";

import {
  createFixtureCustomer,
  createFixtureOrder,
  createFixtureVariant,
} from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";
import { isVariantFree, openTransaction, untilLockWait } from "../../../test/lock-fixtures";
import { storefrontMessages } from "../../../test/storefront-fixtures";

const payload = await integrationPayload();

const systemActor = { id: null, type: "system", } as const;

async function inTransaction(
  database: Payload,
  work: (req: PayloadRequest) => Promise<void>,
  context: Record<string, unknown> = { skipRevalidate: true, },
): Promise<void> {
  const req = await createLocalReq({ context, }, database);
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
  const database: Payload = payload;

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

  /** A product with one model per given stock, and the tags that its page and its cards carry. */
  async function productWithModels([first = 0, ...others]: number[]) {
    const { relationId } = await import("@/shared/lib");
    const variant = await createFixtureVariant(database, { stockQuantity: first, });
    const product = relationId(variant.product);
    const variants = [variant.id];

    for (const stockQuantity of others) {
      const { id } = await database.create({
        collection: "product-variants",
        context: { skipRevalidate: true, },
        data: { price: 5, product, sku: `${variant.sku}-${variants.length}`, stockQuantity, title: "دیگر", },
        overrideAccess: true,
      });

      variants.push(id);
    }

    return { card: `product-card:${product}`, page: `product-id:${product}`, variants, };
  }

  /** What the storefront hears of an order: each step changes the stock of one model. */
  async function messagesOf(t: TestContext, steps: { delta: number; variantId: number | undefined }[], context = {}) {
    const { adjustStock } = await import("./stock.service");
    const messages = await storefrontMessages(t);

    await inTransaction(database, async (req) => {
      for (const { delta, variantId } of steps) {
        assert.ok(variantId !== undefined);
        await adjustStock(req, { actor: systemActor, delta, reason: delta < 0 ? "order-placed" : "return", variantId, });
      }
      assert.deepEqual(messages, [], "nothing leaves before the commit");
    }, context);

    return messages;
  }

  test("a sale tells the storefront of the page of the product only, while there is stock", async (t) => {
    const { page, variants: [id] } = await productWithModels([5]);

    assert.deepEqual(await messagesOf(t, [{ delta: -1, variantId: id, }]), [[page]]);
  });

  test("a write that skips the storefront, like the seed, tells it nothing", async (t) => {
    const { variants: [id] } = await productWithModels([1]);

    assert.deepEqual(await messagesOf(t, [{ delta: -1, variantId: id, }], { skipRevalidate: true, }), []);
  });

  for (const [change, stock, delta] of [["sells out", 1, -1], ["comes back", 0, 1]] as const) {
    test(`a model that ${change} also clears the cards of its product and the lists of what is in stock`, async (t) => {
      const { card, page, variants: [id] } = await productWithModels([stock]);

      assert.deepEqual(await messagesOf(t, [{ delta, variantId: id, }]), [[page, card, "product-stock"]]);
    });
  }

  test("an order with two models of one product, where only the first sells out, still clears the lists in one message", async (t) => {
    const { card, page, variants: [first, second] } = await productWithModels([1, 5]);

    assert.deepEqual(
      await messagesOf(t, [{ delta: -1, variantId: first, }, { delta: -1, variantId: second, }]),
      [[page, card, "product-stock"]],
    );
  });

  test("an order with two products sends one message for both", async (t) => {
    const first = await productWithModels([5]);
    const second = await productWithModels([5]);
    const steps = [{ delta: -1, variantId: first.variants[0], }, { delta: -1, variantId: second.variants[0], }];

    assert.deepEqual(await messagesOf(t, steps), [[first.page, second.page]]);
  });

  test("a request that rolls one order back and commits the next sends the tags of the next one only", async (t) => {
    const { adjustStock } = await import("./stock.service");
    const refused = await productWithModels([1]);
    const placed = await productWithModels([5]);
    const messages = await storefrontMessages(t);
    const req = await createLocalReq({}, database);
    const sell = async (variantId: number | undefined) => {
      assert.ok(variantId !== undefined);
      await initTransaction(req);
      await adjustStock(req, { actor: systemActor, delta: -1, reason: "order-placed", variantId, });
    };

    await sell(refused.variants[0]);
    await killTransaction(req);
    await sell(placed.variants[0]);
    await commitTransaction(req);

    assert.deepEqual(messages, [[placed.page]]);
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
