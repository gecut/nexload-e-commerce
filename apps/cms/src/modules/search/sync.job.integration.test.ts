import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after, before } from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { createLocalReq } from "payload";

import { createTestRevalidator } from "@nexload-sdk/payload-revalidate/testing";

import type { ProductSearchDocument } from "./product-document.mapper";
import type { ProductIndexPort } from "./product-index.types";

import { createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

type FakeIndex = {
  calls: { remove: number; replaceAll: number; upsert: number };
  docs: Map<number, ProductSearchDocument>;
  port: ProductIndexPort;
};

/** In-memory `ProductIndexPort`; `overrides` replace single methods. */
function fakeIndex(overrides: Partial<ProductIndexPort> = {}): FakeIndex {
  const docs = new Map<number, ProductSearchDocument>();
  const calls = { remove: 0, replaceAll: 0, upsert: 0, };
  const port: ProductIndexPort = {
    async remove(ids) {
      calls.remove += 1;
      for (const id of ids) docs.delete(id);
    },
    async replaceAll(batches) {
      calls.replaceAll += 1;
      const next = new Map<number, ProductSearchDocument>();

      for await (const batch of batches) for (const doc of batch) next.set(doc.id, doc);
      docs.clear();
      for (const [id, doc] of next) docs.set(id, doc);
    },
    async search() {
      throw new Error("search is not used by the sync");
    },
    async settingsDrifted() {
      return false;
    },
    async upsert(documents) {
      calls.upsert += 1;
      for (const doc of documents) docs.set(doc.id, doc);
    },
    ...overrides,
  };

  return { calls, docs, port, };
}

async function jobReq(database: Payload): Promise<PayloadRequest> {
  return createLocalReq({ context: { skipRevalidate: true, }, }, database);
}

function productIdOf(variant: { product: number | { id: number } }): number {
  return typeof variant.product === "number" ? variant.product : variant.product.id;
}

async function productRows(database: Payload, productId: number) {
  const { docs } = await database.find({
    collection: "outbox-events",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    where: { aggregateId: { equals: String(productId), }, type: { equals: "search.product.sync", }, },
  });

  return docs;
}

/** Deletes a fixture product with its variants, category links, categories and search rows. */
async function removeFixtureProduct(database: Payload, productId: number): Promise<void> {
  const context = { skipRevalidate: true, };
  const links = await database.find({
    collection: "product-categories",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    where: { product: { equals: productId, }, },
  });

  await database.delete({ collection: "product-variants", context, overrideAccess: true, where: { product: { equals: productId, }, }, });
  await database.delete({ collection: "product-categories", context, overrideAccess: true, where: { product: { equals: productId, }, }, });
  for (const link of links.docs) {
    const categoryId = typeof link.category === "number" ? link.category : link.category.id;

    await database.delete({ collection: "categories", context, id: categoryId, overrideAccess: true, });
  }
  await database.delete({ collection: "products", context, id: productId, overrideAccess: true, });
  await database.delete({
    collection: "outbox-events",
    overrideAccess: true,
    where: { aggregateId: { equals: String(productId), }, type: { equals: "search.product.sync", }, },
  });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const cleanup: (() => Promise<unknown>)[] = [];
  const { runSearchSync } = await import("./sync.job");
  const database = payload;

  async function runOnce(port: ProductIndexPort, options?: Parameters<typeof runSearchSync>[4]) {
    const { calls, revalidator } = createTestRevalidator();
    const result = await runSearchSync(await jobReq(database), port, randomUUID(), revalidator, options);

    await revalidator.flush();

    return { calls, result };
  }

  async function publishedProduct(): Promise<number> {
    const productId = productIdOf(await createFixtureVariant(database, { published: true, stockQuantity: 1, }));

    cleanup.push(() => removeFixtureProduct(database, productId));

    return productId;
  }

  before(async () => {
    // Settle search rows other files left pending, so each test sees its own batch.
    for (let run = 0; run < 50; run += 1) {
      const { result } = await runOnce(fakeIndex().port);

      if (result.synced + result.removed + result.failed === 0 && !result.rebuilt) break;
    }
  });

  after(async () => {
    for (const run of cleanup.reverse()) await run();
  });

  test("a published product is upserted with its active price, then the catalog is revalidated once", async () => {
    const productId = await publishedProduct();
    const index = fakeIndex();
    const { calls, result } = await runOnce(index.port);

    assert.equal(index.docs.get(productId)?.minPrice, 100_000);
    assert.ok(result.synced >= 1);
    assert.equal(calls.length, 1);
    assert.deepEqual([...(calls[0]?.tags ?? [])].sort(), ["catalog", "products"]);
    for (const row of await productRows(payload, productId)) assert.equal(row.status, "delivered");
  });

  test("an unpublished product is removed from the index", async () => {
    const productId = await publishedProduct();
    const index = fakeIndex();

    await runOnce(index.port);
    assert.ok(index.docs.has(productId));
    await payload.update({
      collection: "products",
      context: { skipRevalidate: true, },
      data: { status: "draft", },
      id: productId,
      overrideAccess: true,
    });
    const { result } = await runOnce(index.port);

    assert.equal(index.docs.has(productId), false);
    assert.ok(result.removed >= 1);
  });

  test("drifted settings rebuild every published product, even without events", async () => {
    const publishedId = await publishedProduct();
    const draftId = productIdOf(await createFixtureVariant(payload, { stockQuantity: 1, }));

    cleanup.push(() => removeFixtureProduct(payload, draftId));
    await runOnce(fakeIndex().port);
    let checks = 0;
    // Drifted until the rebuild applied the settings: the check after the rebuild reports none.
    const index = fakeIndex({
      settingsDrifted: async () => {
        checks += 1;

        return checks === 1;
      },
    });
    const { calls, result } = await runOnce(index.port);

    assert.equal(index.calls.replaceAll, 1);
    assert.equal(index.calls.upsert, 0);
    assert.equal(result.rebuilt, true);
    assert.ok(index.docs.has(publishedId));
    assert.equal(index.docs.has(draftId), false);
    assert.equal(calls.length, 1);
  });

  test("drift that persists after a rebuild warns once and stops drift rebuilds for the process", async () => {
    const index = fakeIndex({ settingsDrifted: async () => true, });
    const capture = captureLogs("cms", "trace");
    const first = await runOnce(index.port);

    assert.equal(first.result.rebuilt, true);
    assert.equal(index.calls.replaceAll, 1);
    const warnings = capture.records().filter((record) => record.event === "search.sync.settings_drift_persistent");

    assert.equal(warnings.length, 1);
    assert.equal(warnings[0]?.level, "warn");

    const second = await runOnce(index.port);

    assert.equal(second.result.rebuilt, false);
    assert.equal(index.calls.replaceAll, 1);
    assert.equal(capture.records().filter((record) => record.event === "search.sync.settings_drift_persistent").length, 1);
  });

  test("the syncSearchIndex task can be queued", async () => {
    const job = await database.jobs.queue({ input: {}, queue: "search", task: "syncSearchIndex", });

    // The cron of the config may run and remove the job first; a delete by `where` accepts that, a delete by id throws.
    cleanup.push(() => database.delete({ collection: "payload-jobs", overrideAccess: true, where: { id: { equals: job.id, }, }, }));
    assert.equal(job.taskSlug, "syncSearchIndex");
    assert.equal(job.queue, "search");
  });

  test("a failed index write fails every claimed event, revalidates nothing, and retries later", async () => {
    const productId = await publishedProduct();
    const failing = fakeIndex({
      upsert: async () => {
        throw new Error("meilisearch unavailable");
      },
    });
    const failedRun = await runOnce(failing.port);
    const rows = await productRows(payload, productId);

    assert.ok(failedRun.result.failed >= 1);
    assert.equal(failedRun.calls.length, 0);
    assert.ok(rows.length > 0);
    for (const row of rows) {
      assert.equal(row.status, "failed");
      assert.equal(row.lastError, "SEARCH_SYNC_FAILED");
    }

    const blocked = fakeIndex();

    await runOnce(blocked.port);
    assert.equal(blocked.docs.has(productId), false, "a failed event waits for nextAttemptAt");

    await payload.update({
      collection: "outbox-events",
      data: { nextAttemptAt: new Date(Date.now() - 1_000).toISOString(), },
      overrideAccess: true,
      where: { id: { in: rows.map((row) => row.id), }, },
    });
    const index = fakeIndex();

    await runOnce(index.port);
    assert.ok(index.docs.has(productId));
    for (const row of await productRows(payload, productId)) assert.equal(row.status, "delivered");
  });

  test("a rebuild event replaces the index once and is delivered", async () => {
    const productId = await publishedProduct();
    const rebuild = await payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "catalog",
        aggregateId: "catalog",
        nextAttemptAt: new Date().toISOString(),
        payload: {},
        status: "pending",
        type: "search.catalog.rebuild",
      },
      overrideAccess: true,
    });

    cleanup.push(() => payload.delete({ collection: "outbox-events", id: rebuild.id, overrideAccess: true, }));
    const index = fakeIndex();
    const { result } = await runOnce(index.port);
    const row = await payload.findByID({ collection: "outbox-events", depth: 0, id: rebuild.id, overrideAccess: true, });

    assert.equal(index.calls.replaceAll, 1);
    assert.equal(index.calls.upsert, 0);
    assert.equal(result.rebuilt, true);
    assert.ok(index.docs.has(productId), "product events of the batch are covered by the rebuild");
    assert.equal(row.status, "delivered");
    for (const productRow of await productRows(payload, productId)) assert.equal(productRow.status, "delivered");
  });

  test("an unreachable index leaves events pending, warns once per outage, and warns again after a recovery", async () => {
    const productId = await publishedProduct();
    const down = fakeIndex({
      settingsDrifted: async () => {
        throw new Error("fetch failed");
      },
    });
    const capture = captureLogs("cms", "trace");
    const unavailable = () => capture.records().filter((record) => record.event === "search.sync.index_unavailable");

    const first = await runOnce(down.port);

    assert.deepEqual(first.result, { failed: 0, rebuilt: false, removed: 0, synced: 0, });
    assert.equal(first.calls.length, 0);
    assert.equal(unavailable().length, 1);
    assert.equal(unavailable()[0]?.level, "warn");
    for (const row of await productRows(payload, productId)) {
      assert.equal(row.status, "pending");
      assert.equal(row.attempts, 0);
    }

    await runOnce(down.port);
    assert.equal(unavailable().length, 1, "one warning per outage");

    const up = fakeIndex();

    await runOnce(up.port);
    assert.ok(up.docs.has(productId));
    assert.equal(capture.records().filter((record) => record.event === "search.sync.index_recovered").length, 1);

    await runOnce(down.port);
    assert.equal(unavailable().length, 2, "a new outage warns again");
    // Ends reachable, so the outage flag does not leak into later tests.
    await runOnce(fakeIndex().port);
  });

  test("an event that fails for the last time enqueues one catalog rebuild", async () => {
    const retryableRebuilds = async () => (await payload.find({
      collection: "outbox-events",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      where: {
        attempts: { less_than: 10, },
        status: { in: ["pending", "failed", "processing"], },
        type: { equals: "search.catalog.rebuild", },
      },
    })).docs;
    const failing = fakeIndex({
      upsert: async () => {
        throw new Error("meilisearch unavailable");
      },
    });
    const lastAttempt = async (productId: number) => {
      // One attempt left: the next claim reaches the maximum.
      await payload.update({
        collection: "outbox-events",
        data: { attempts: 9, },
        overrideAccess: true,
        where: { aggregateId: { equals: String(productId), }, type: { equals: "search.product.sync", }, },
      });
      await runOnce(failing.port);
    };

    assert.equal((await retryableRebuilds()).length, 0);
    const firstId = await publishedProduct();

    await lastAttempt(firstId);
    for (const row of await productRows(payload, firstId)) assert.equal(row.attempts, 10);
    const rebuilds = await retryableRebuilds();

    assert.equal(rebuilds.length, 1);
    assert.equal(rebuilds[0]?.status, "pending");
    cleanup.push(() => payload.delete({
      collection: "outbox-events",
      overrideAccess: true,
      where: { id: { in: rebuilds.map((row) => row.id), }, },
    }));

    // The pending rebuild stays due while a second event fails for good: no duplicate.
    const secondId = await publishedProduct();

    await payload.update({
      collection: "outbox-events",
      data: { nextAttemptAt: new Date(Date.now() + 60_000).toISOString(), },
      overrideAccess: true,
      where: { id: { in: rebuilds.map((row) => row.id), }, },
    });
    await lastAttempt(secondId);
    assert.equal((await retryableRebuilds()).length, 1);

    await payload.update({
      collection: "outbox-events",
      data: { nextAttemptAt: new Date(Date.now() - 1_000).toISOString(), },
      overrideAccess: true,
      where: { id: { in: rebuilds.map((row) => row.id), }, },
    });
    const index = fakeIndex();

    await runOnce(index.port);
    assert.equal(index.calls.replaceAll, 1);
    assert.ok(index.docs.has(firstId) && index.docs.has(secondId), "the rebuild restores both products");
  });

  test("one run keeps claiming until fewer than the claim limit are due", async () => {
    const productIds = [await publishedProduct(), await publishedProduct(), await publishedProduct()];
    const index = fakeIndex();
    const { calls, result } = await runOnce(index.port, { claimLimit: 2, });

    assert.ok(index.calls.upsert >= 2, "more than one batch");
    for (const productId of productIds) {
      assert.ok(index.docs.has(productId));
      for (const row of await productRows(payload, productId)) assert.equal(row.status, "delivered");
    }
    assert.ok(result.synced >= productIds.length);
    assert.equal(calls.length, 1, "one revalidation after the loop");
  });

  test("a second run while one is in progress returns without claiming", async () => {
    const productId = await publishedProduct();
    let release = (): void => {};
    let entered = (): void => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const started = new Promise<void>((resolve) => {
      entered = resolve;
    });
    const held = fakeIndex();
    const first = fakeIndex({
      // Holds the first run (and its lock) inside the index write.
      upsert: async (documents) => {
        entered();
        await gate;
        await held.port.upsert(documents);
      },
    });
    const second = fakeIndex();
    const firstRun = runOnce(first.port);

    await started;
    // Written while the first run holds the lock: the second run must leave these rows pending.
    const laterId = await publishedProduct();
    const secondRun = await runOnce(second.port);

    assert.deepEqual(secondRun.result, { failed: 0, rebuilt: false, removed: 0, synced: 0, });
    assert.deepEqual(second.calls, { remove: 0, replaceAll: 0, upsert: 0, });
    const laterRows = await productRows(payload, laterId);

    assert.ok(laterRows.length > 0);
    for (const row of laterRows) assert.equal(row.status, "pending");

    release();
    await firstRun;
    assert.ok(held.docs.has(productId));
  });
}
