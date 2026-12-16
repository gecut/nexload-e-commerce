import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import type { ProductSearchDocument } from "./product-document.mapper";
import type { ProductSearchRequest } from "./product-index.types";

import { createMeilisearchProductIndex } from "./meilisearch-product-index.adapter";

/**
 * Runs against a real Meilisearch (`MEILISEARCH_TEST_URL`, `MEILISEARCH_TEST_KEY`).
 * It replaces the whole `products` index: point it only at a throwaway instance.
 */
const url = process.env.MEILISEARCH_TEST_URL;
const skip = !url;
const index = createMeilisearchProductIndex(url ?? "http://localhost:7700", process.env.MEILISEARCH_TEST_KEY ?? "");

function document(id: number, title: string, prices: number[]): ProductSearchDocument {
  return {
    categorySlugs: [],
    createdAt: Date.now(),
    id,
    minPrice: Math.min(...prices),
    prices,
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
});

after(async () => {
  if (skip) return;
  await index.remove([P1, P2]);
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
