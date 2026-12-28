import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import test, { after } from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { createLocalReq } from "payload";

import type { ProductIndexPort, ProductSearchResult } from "../search";

import { createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const NO_FACETS: ProductSearchResult["facets"] = { categories: {}, tags: {}, };

function fakePort(search: ProductIndexPort["search"]): ProductIndexPort {
  const unused = async () => {
    throw new Error("unused by the read path");
  };

  return { remove: unused, replaceAll: unused, search, settingsDrifted: unused, upsert: unused, };
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const context = { skipRevalidate: true, };
  const cleanup: (() => Promise<unknown>)[] = [];
  const { createListStorefrontProductsHandler } = await import("./_storefront-products.operations");

  const input = {
    brands: [] as string[],
    inStock: false,
    onSale: false,
    page: 1,
    pageSize: 12,
    query: "کلاه",
    sort: "newest" as const,
    tags: [] as string[],
  };

  async function readReq(): Promise<PayloadRequest> {
    return createLocalReq({ context, }, database);
  }

  async function publishedProduct(): Promise<number> {
    const variant = await createFixtureVariant(database, { published: true, stockQuantity: 1, });
    const productId = typeof variant.product === "number" ? variant.product : variant.product.id;

    cleanup.push(async () => {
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
        where: { aggregateId: { equals: String(productId), }, },
      });
    });

    return productId;
  }

  after(async () => {
    for (const run of cleanup.reverse()) await run();
  });

  test("index order is kept and totals come from the index", async () => {
    const [first, second, third] = [await publishedProduct(), await publishedProduct(), await publishedProduct()];
    const facets = { categories: { x: 3, }, tags: {}, };
    const handler = createListStorefrontProductsHandler(() => fakePort(async () => ({
      facets,
      ids: [third, first, second],
      totalHits: 30,
    })));
    const result = await handler({ input, req: await readReq(), } as never);

    assert.deepEqual(result.items.map((item) => item.id), [third, first, second]);
    assert.equal(result.totalItems, 30);
    assert.equal(result.totalPages, 3);
    assert.deepEqual(result.facets, facets);
  });

  test("a product that is no longer published is dropped", async () => {
    const live = await publishedProduct();
    const hidden = await publishedProduct();

    await database.update({ collection: "products", context, data: { status: "draft", }, id: hidden, overrideAccess: true, });
    const handler = createListStorefrontProductsHandler(() => fakePort(async () => ({
      facets: NO_FACETS,
      ids: [hidden, live, 999_999_999],
      totalHits: 3,
    })));
    const result = await handler({ input, req: await readReq(), } as never);

    assert.deepEqual(result.items.map((item) => item.id), [live]);
  });

  for (const [name, search] of [
    ["throws", async () => {
      throw new Error("meili down");
    }],
    ["never resolves", () => new Promise<ProductSearchResult>(() => {})]
  ] as const) {
    test(`index that ${name} falls back to Postgres`, async () => {
      const now = new Date();
      const clock = () => now;
      const handler = createListStorefrontProductsHandler(() => fakePort(search), clock);
      const baseline = await createListStorefrontProductsHandler(() => null, clock)({ input, req: await readReq(), } as never);
      const capture = captureLogs("cms", "trace");
      const result = await handler({ input, req: await readReq(), } as never);
      const warnings = capture.records().filter((record) => record.event === "catalog.search.fallback");

      assert.deepEqual(result, baseline);
      assert.equal(result.facets, null);
      assert.equal(warnings.length, 1);
      assert.equal(warnings[0]?.level, "warn");
      assert.equal(warnings[0].reason, "index_unavailable");
      assert.ok(!capture.lines.join("\n").includes(input.query));
    });
  }

  test("a query-less listing never calls the index", async () => {
    let calls = 0;
    const handler = createListStorefrontProductsHandler(() => fakePort(async () => {
      calls += 1;

      return { facets: NO_FACETS, ids: [], totalHits: 0, };
    }));
    const result = await handler({ input: { ...input, query: undefined, }, req: await readReq(), } as never);

    assert.equal(calls, 0);
    assert.equal(result.facets, null);
  });
}
