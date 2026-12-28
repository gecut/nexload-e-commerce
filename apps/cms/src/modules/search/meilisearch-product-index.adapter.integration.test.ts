import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after, before } from "node:test";

import { Meilisearch } from "meilisearch";

import type { ProductSearchDocument } from "./product-document.mapper";
import type { ProductSearchRequest } from "./product-index.types";

import { createMeilisearchProductIndex } from "./meilisearch-product-index.adapter";

/**
 * Runs against a real Meilisearch (`MEILISEARCH_TEST_URL`, `MEILISEARCH_TEST_KEY`).
 * It works in its own random `products_test_*` index (and its rebuild index) and
 * deletes both afterwards; the real `products` index is never touched.
 */
const url = process.env.MEILISEARCH_TEST_URL;
const skip = !url;
const indexUid = `products_test_${randomUUID().replaceAll("-", "")}`;
const index = createMeilisearchProductIndex(url ?? "http://localhost:7700", process.env.MEILISEARCH_TEST_KEY ?? "", { indexUid, });

function document(id: number, title: string, prices: number[]): ProductSearchDocument {
  return {
    brandSlug: null,
    categorySlugs: [],
    createdAt: Date.now(),
    id,
    inStock: true,
    minPrice: Math.min(...prices),
    onSale: false,
    prices,
    salesScore: 0,
    searchText: title,
    skus: [`SKU-${id}`],
    tagSlugs: [],
    title,
  };
}

const P1 = 9_000_001;
const P2 = 9_000_002;

function request(text: string, filter: string[] = []): ProductSearchRequest {
  return { filter, page: 1, pageSize: 10, sort: [], text, };
}

async function idsFor(text: string, filter: string[] = []): Promise<number[]> {
  return (await index.search(request(text, filter), AbortSignal.timeout(5000))).ids;
}

before(async () => {
  if (skip) return;
  async function* batches() {
    yield [document(P1, "جوراب پشمی", [100, 500]), document(P2, "کلاه بافتنی", [250])];
  }

  await index.replaceAll(batches());
  // A rebuild applies the settings; drift right after it would rebuild on every sync run.
  assert.equal(await index.settingsDrifted(), false);
});

after(async () => {
  if (skip) return;
  const client = new Meilisearch({ apiKey: process.env.MEILISEARCH_TEST_KEY ?? "", host: url, });

  await client.deleteIndexIfExists(indexUid);
  await client.deleteIndexIfExists(`${indexUid}_rebuild`);
});

test("a range is checked per element, not across the whole array", { skip, }, async () => {
  // P1 has prices 100 and 500: only P2 has a price inside 200..300.
  assert.deepEqual(await idsFor("", ["prices 200 TO 300"]), [P2]);
});

test("a one-letter typo still finds the product", { skip, }, async () => {
  assert.deepEqual(await idsFor("کلاا"), [P2]);
});

test("a prefix of the first word finds the product", { skip, }, async () => {
  assert.deepEqual(await idsFor("کلا"), [P2]);
});
