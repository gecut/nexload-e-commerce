import type { Payload } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after } from "node:test";

import { createLocalReq, initTransaction, killTransaction } from "payload";

import { createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

type SearchType = "search.catalog.rebuild" | "search.product.sync";

async function searchRows(database: Payload, type: SearchType, productId?: number) {
  const { docs } = await database.find({
    collection: "outbox-events",
    limit: 100,
    overrideAccess: true,
    pagination: false,
    where: {
      and: [
        { type: { equals: type, }, },
        ...(productId === undefined ? [] : [{ aggregateId: { equals: String(productId), }, }]),
      ],
    },
  });

  return docs;
}

async function clearProductRows(database: Payload, productId: number): Promise<void> {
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

  after(async () => {
    for (const run of cleanup) await run();
  });

  test("updating a variant price enqueues one product sync row", async () => {
    const variant = await createFixtureVariant(payload, { stockQuantity: 1, });
    const productId = typeof variant.product === "number" ? variant.product : variant.product.id;

    cleanup.push(() => clearProductRows(payload, productId));
    await clearProductRows(payload, productId);
    await payload.update({
      collection: "product-variants",
      context: { skipRevalidate: true, },
      data: { price: 250_000, },
      id: variant.id,
      overrideAccess: true,
    });
    const rows = await searchRows(payload, "search.product.sync", productId);

    const [row] = rows;

    assert.equal(rows.length, 1);
    assert.ok(row);
    assert.deepEqual(row.payload, { productId, });
    assert.equal(row.aggregate, "product");
    assert.equal(row.status, "pending");
  });

  test("a killed transaction leaves no search row", async () => {
    const variant = await createFixtureVariant(payload, { stockQuantity: 1, });
    const productId = typeof variant.product === "number" ? variant.product : variant.product.id;

    cleanup.push(() => clearProductRows(payload, productId));
    await clearProductRows(payload, productId);
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, payload);
    const started = await initTransaction(req);

    assert.equal(started, true);
    await payload.update({
      collection: "products",
      data: { title: "عنوان جدید", },
      id: productId,
      overrideAccess: true,
      req,
    });
    const inside = await payload.find({
      collection: "outbox-events",
      overrideAccess: true,
      req,
      where: { aggregateId: { equals: String(productId), }, type: { equals: "search.product.sync", }, },
    });

    assert.equal(inside.docs.length, 1);
    await killTransaction(req);
    const rows = await searchRows(payload, "search.product.sync", productId);

    assert.equal(rows.length, 0);
  });

  test("tag: create enqueues none, a listed field one rebuild, an unlisted field none", async () => {
    const startedAt = new Date().toISOString();
    const suffix = randomUUID();
    // Counted, not listed: rows other files left behind can pass the list limit.
    const rebuildCount = async () => (await payload.count({
      collection: "outbox-events",
      overrideAccess: true,
      where: { type: { equals: "search.catalog.rebuild", }, },
    })).totalDocs;
    const baseline = await rebuildCount();
    const tag = await payload.create({
      collection: "tags",
      context: { skipRevalidate: true, },
      data: { group: "other", slug: `tag-${suffix}`, slugLock: false, title: "برچسب", },
      overrideAccess: true,
    });

    cleanup.push(() => payload.delete({ collection: "tags", id: tag.id, overrideAccess: true, }));
    cleanup.push(() => payload.delete({
      collection: "outbox-events",
      overrideAccess: true,
      where: { createdAt: { greater_than_equal: startedAt, }, type: { equals: "search.catalog.rebuild", }, },
    }));
    assert.equal(await rebuildCount(), baseline);

    await payload.update({
      collection: "tags",
      context: { skipRevalidate: true, },
      data: { title: "برچسب جدید", },
      id: tag.id,
      overrideAccess: true,
    });
    assert.equal(await rebuildCount(), baseline + 1);

    await payload.update({
      collection: "tags",
      context: { skipRevalidate: true, },
      data: { group: "season", },
      id: tag.id,
      overrideAccess: true,
    });
    assert.equal(await rebuildCount(), baseline + 1);
  });

  test("a brand that changes its name or address rebuilds the index once, another logo does not", async () => {
    const startedAt = new Date().toISOString();
    const context = { skipRevalidate: true, };
    const rebuildCount = async () => (await payload.count({
      collection: "outbox-events",
      overrideAccess: true,
      where: { type: { equals: "search.catalog.rebuild", }, },
    })).totalDocs;
    const brand = await payload.create({
      collection: "brands",
      context,
      data: { slug: `brand-${randomUUID()}`, slugLock: false, title: "برند", },
      overrideAccess: true,
    });
    const baseline = await rebuildCount();

    cleanup.push(() => payload.delete({ collection: "brands", id: brand.id, overrideAccess: true, }));
    cleanup.push(() => payload.delete({
      collection: "outbox-events",
      overrideAccess: true,
      where: { createdAt: { greater_than_equal: startedAt, }, type: { equals: "search.catalog.rebuild", }, },
    }));
    for (const [data, rebuilds] of [
      [{ title: "برند تازه", }, 1],
      [{ slug: `brand-${randomUUID()}`, }, 2],
      [{ logo: null, }, 2]
    ] as const) {
      await payload.update({ collection: "brands", context, data, id: brand.id, overrideAccess: true, });
      assert.equal(await rebuildCount(), baseline + rebuilds);
    }
  });

  test("deleting a product enqueues a product sync row", async () => {
    const variant = await createFixtureVariant(payload, { stockQuantity: 1, });
    const productId = typeof variant.product === "number" ? variant.product : variant.product.id;

    cleanup.push(() => clearProductRows(payload, productId));
    await payload.delete({
      collection: "product-variants",
      context: { skipRevalidate: true, },
      id: variant.id,
      overrideAccess: true,
    });
    await clearProductRows(payload, productId);
    await payload.delete({
      collection: "products",
      context: { skipRevalidate: true, },
      id: productId,
      overrideAccess: true,
    });
    const rows = await searchRows(payload, "search.product.sync", productId);

    const [row] = rows;

    assert.equal(rows.length, 1);
    assert.ok(row);
    assert.deepEqual(row.payload, { productId, });
  });
}
