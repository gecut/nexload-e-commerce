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
    cleanup.push(() => clearProductRows(payload, productId));
  });

  test("a killed transaction leaves no search row", async () => {
    const variant = await createFixtureVariant(payload, { stockQuantity: 1, });
    const productId = typeof variant.product === "number" ? variant.product : variant.product.id;

    await clearProductRows(payload, productId);
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, payload);

    await initTransaction(req);
    await payload.update({
      collection: "products",
      data: { title: "عنوان جدید", },
      id: productId,
      overrideAccess: true,
      req,
    });
    await killTransaction(req);
    const rows = await searchRows(payload, "search.product.sync", productId);

    assert.equal(rows.length, 0);
    cleanup.push(() => clearProductRows(payload, productId));
  });

  test("renaming a tag enqueues one rebuild row; a non-listed field enqueues none", async () => {
    const suffix = randomUUID();
    const tag = await payload.create({
      collection: "tags",
      context: { skipRevalidate: true, },
      data: { group: "other", slug: `tag-${suffix}`, slugLock: false, title: "برچسب", },
      overrideAccess: true,
    });

    cleanup.push(() => payload.delete({ collection: "tags", id: tag.id, overrideAccess: true, }));
    const before = (await searchRows(payload, "search.catalog.rebuild")).length;

    await payload.update({
      collection: "tags",
      context: { skipRevalidate: true, },
      data: { title: "برچسب جدید", },
      id: tag.id,
      overrideAccess: true,
    });
    const afterRename = (await searchRows(payload, "search.catalog.rebuild")).length;

    assert.equal(afterRename, before + 1);

    await payload.update({
      collection: "tags",
      context: { skipRevalidate: true, },
      data: { title: "برچسب جدید", },
      id: tag.id,
      overrideAccess: true,
    });
    assert.equal((await searchRows(payload, "search.catalog.rebuild")).length, afterRename);
    cleanup.push(() => payload.delete({
      collection: "outbox-events",
      overrideAccess: true,
      where: { type: { equals: "search.catalog.rebuild", }, },
    }));
  });

  test("deleting a product enqueues a product sync row", async () => {
    const variant = await createFixtureVariant(payload, { stockQuantity: 1, });
    const productId = typeof variant.product === "number" ? variant.product : variant.product.id;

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
    cleanup.push(() => clearProductRows(payload, productId));
  });
}
