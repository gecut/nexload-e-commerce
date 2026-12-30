import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import test from "node:test";

import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, createLocalReq, killTransaction } from "payload";

import { createTestRevalidator } from "@nexload-sdk/payload-revalidate/testing";

import type { ProductVariant } from "../../generated/payload-types";

import { createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";
import { openTransaction, untilLockWait } from "../../../test/lock-fixtures";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { postgresTransaction, relationId } = await import("@/shared/lib");
  const { applySaleBoundaries } = await import("./sale-boundaries.job");
  const { adjustStock } = await import("./stock.service");

  async function run(time: Date | string, send?: () => Promise<void>) {
    const { calls, revalidator } = createTestRevalidator();
    const output = await applySaleBoundaries(await createLocalReq({}, database), new Date(time), send ? { send } : revalidator);

    return { output, sends: calls.map(({ tags }) => tags) };
  }

  async function syncRows(productId: number): Promise<number> {
    return (await database.count({
      collection: "outbox-events",
      overrideAccess: true,
      where: { aggregateId: { equals: String(productId), }, type: { equals: "search.product.sync", }, },
    })).totalDocs;
  }

  const stored = async (id: number) => database.findByID({ collection: "product-variants", depth: 0, id, overrideAccess: true, });

  // A day far ahead that no other run uses: the test database is shared.
  const start = Date.UTC(2200, 0, 1) + randomInt(0, 500_000) * 86_400_000;
  const end = start + 2 * 60 * 60_000;
  const window = { saleFrom: new Date(start).toISOString(), salePrice: 1, saleUntil: new Date(end).toISOString(), };

  const secondModel = async (first: ProductVariant) => database.create({
    collection: "product-variants",
    context: { skipRevalidate: true, },
    data: { ...window, price: 5, product: relationId(first.product), sku: `${first.sku}-B`, stockQuantity: 1, title: "دوم", },
    overrideAccess: true,
  });

  test("each boundary is followed once: one search sync per product, one message with exactly this product to the storefront", async () => {
    await run(new Date(start - 1));
    const first = await createFixtureVariant(database, { stockQuantity: 1, variant: window, });
    const second = await secondModel(first);
    const product = relationId(first.product);
    const before = await syncRows(product);
    const nothing = { output: { failed: 0, synced: 0, }, sends: [], };
    const both = {
      output: { failed: 0, synced: 2, },
      sends: [["product-prices", `product-id:${product}`, `product-card:${product}`]],
    };

    assert.deepEqual(await run(new Date(start - 1)), nothing);
    // The start belongs to the window.
    assert.deepEqual(await run(window.saleFrom), both);
    assert.deepEqual([(await stored(first.id)).saleLive, (await stored(second.id)).saleLive], [true, true]);
    assert.equal(await syncRows(product), before + 1);
    assert.deepEqual(await run(new Date(end - 1)), nothing);
    // The end does not.
    assert.deepEqual(await run(window.saleUntil), both);
    assert.deepEqual(await run(window.saleUntil), nothing);
    assert.equal(await syncRows(product), before + 2);

    const after = await stored(first.id);

    assert.deepEqual([after.saleLive, after.updatedAt], [false, first.updatedAt]);
  });

  test("a sale that staff removed is no longer live", async () => {
    await run(new Date(start - 1));
    const variant = await createFixtureVariant(database, { stockQuantity: 1, variant: window, });

    await run(window.saleFrom);
    await database.update({
      collection: "product-variants",
      context: { skipRevalidate: true, },
      data: { saleFrom: null, salePrice: null, saleUntil: null, },
      id: variant.id,
      overrideAccess: true,
    });
    await run(window.saleFrom);

    assert.equal((await stored(variant.id)).saleLive, false);
    await run(window.saleUntil);
  });

  test("a storefront that does not answer fails no run", async () => {
    await run(new Date(start - 1));
    const variant = await createFixtureVariant(database, { stockQuantity: 1, variant: window, });
    const { output } = await run(window.saleFrom, () => Promise.reject(new Error("web is down")));

    assert.ok(output.synced > 0);
    assert.equal((await stored(variant.id)).saleLive, true);
    await run(window.saleUntil);
  });

  /** The job at the start of a sale on two models, while another transaction changes both of them, the lower id first. */
  async function meetsOtherWriter(
    before: (req: PayloadRequest, ids: { high: number; low: number }) => Promise<void>,
    after: (req: PayloadRequest, ids: { high: number; low: number }) => Promise<void>,
  ) {
    await run(new Date(start - 1));
    const first = await createFixtureVariant(database, { stockQuantity: 1, variant: window, });
    const ids = { high: (await secondModel(first)).id, low: first.id, };

    // A row that was written again lies behind the other one, so a scan meets the higher id first.
    await database.update({
      collection: "product-variants",
      context: { skipRevalidate: true, },
      data: { title: "دوباره نوشته", },
      id: ids.low,
      overrideAccess: true,
    });
    const req = await openTransaction(database);

    try {
      await before(req, ids);
      const job = run(window.saleFrom);

      await Promise.race([job, untilLockWait(database, "product_variants")]);
      await after(req, ids);
      await commitTransaction(req);

      assert.equal((await job).output.failed, 0);
      assert.deepEqual([(await stored(ids.low)).saleLive, (await stored(ids.high)).saleLive], [true, true]);
    } finally {
      await killTransaction(req);
      await run(window.saleUntil);
    }
  }

  const give = async (req: PayloadRequest, variantId: number) => adjustStock(req, {
    actor: { id: null, type: "system", },
    delta: 1,
    reason: "order-cancelled",
    variantId,
  });
  /** What the database does for a line of an order that names the model. */
  const nameInLine = async (req: PayloadRequest, variantId: number) => postgresTransaction(req).execute(sql`
    SELECT id FROM product_variants WHERE id = ${variantId} FOR KEY SHARE
  `);

  test("the job and a stock change of both models of a product wait for each other in one order", async () => {
    await meetsOtherWriter(
      async (req, { low }) => give(req, low),
      async (req, { high }) => give(req, high),
    );
  });

  test("the job does not stop an order between its lines", async () => {
    await meetsOtherWriter(
      async (req, { high }) => {
        await nameInLine(req, high);
      },
      async (req, { high, low }) => {
        await nameInLine(req, low);
        await give(req, low);
        await give(req, high);
      },
    );
  });
}
