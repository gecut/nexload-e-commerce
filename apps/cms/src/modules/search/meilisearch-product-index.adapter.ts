import { isDeepStrictEqual } from "node:util";

import {
  type EnqueuedTaskPromise,
  Meilisearch,
  MeilisearchApiError,
  type Settings,
} from "meilisearch";

import type { ProductSearchDocument } from "./product-document.mapper";
import type { ProductIndexPort, ProductSearchRequest } from "./product-index.types";

import { productSearchResponseSchema } from "./meilisearch-response.schema";
import {
  PRODUCT_INDEX_SETTINGS,
  PRODUCT_INDEX_UID,
  PRODUCT_REBUILD_INDEX_UID,
} from "./product-index.constants";

const WRITE_TIMEOUT_MS = 10_000;
// A rebuild applies settings and swaps indexes, which can take longer than one write.
const REBUILD_TIMEOUT_MS = 120_000;

async function waitForSuccess(task: EnqueuedTaskPromise, timeout: number): Promise<void> {
  const finished = await task.waitTask({ timeout });

  if (finished.status !== "succeeded") {
    throw new Error(
      `Meilisearch task ${finished.uid} ${finished.status}: ${finished.error?.message ?? "no detail"}`,
    );
  }
}

function isIndexNotFound(error: unknown): boolean {
  return error instanceof MeilisearchApiError && error.cause?.code === "index_not_found";
}

// Attribute order matters for searchable attributes and ranking rules; the
// filterable and sortable lists are sets, so they are compared sorted.
function comparableSettings(settings: Settings) {
  const filterable = settings.filterableAttributes;

  return {
    faceting: settings.faceting?.maxValuesPerFacet,
    filterable: filterable === undefined || filterable === null ? filterable : filterable.map(String).toSorted(),
    localized: settings.localizedAttributes,
    pagination: settings.pagination?.maxTotalHits,
    ranking: settings.rankingRules,
    searchable: settings.searchableAttributes,
    sortable: settings.sortableAttributes?.toSorted(),
  };
}

export function createMeilisearchProductIndex(url: string, apiKey: string): ProductIndexPort {
  const client = new Meilisearch({ apiKey, host: url });
  const products = client.index<ProductSearchDocument>(PRODUCT_INDEX_UID);

  async function indexExists(uid: string): Promise<boolean> {
    try {
      await client.getRawIndex(uid);

      return true;
    } catch (error) {
      if (isIndexNotFound(error)) return false;
      throw error;
    }
  }

  return {
    async remove(ids) {
      if (ids.length === 0) return;
      await waitForSuccess(products.deleteDocuments(ids), WRITE_TIMEOUT_MS);
    },

    async replaceAll(batches) {
      await client.deleteIndexIfExists(PRODUCT_REBUILD_INDEX_UID);
      await waitForSuccess(
        client.createIndex(PRODUCT_REBUILD_INDEX_UID, { primaryKey: "id" }),
        REBUILD_TIMEOUT_MS,
      );
      const rebuild = client.index<ProductSearchDocument>(PRODUCT_REBUILD_INDEX_UID);
      await waitForSuccess(rebuild.updateSettings(PRODUCT_INDEX_SETTINGS), REBUILD_TIMEOUT_MS);
      for await (const batch of batches) {
        if (batch.length === 0) continue;
        await waitForSuccess(rebuild.addDocuments(batch, { primaryKey: "id" }), REBUILD_TIMEOUT_MS);
      }
      // A swap needs both indexes to exist.
      if (!(await indexExists(PRODUCT_INDEX_UID))) {
        await waitForSuccess(
          client.createIndex(PRODUCT_INDEX_UID, { primaryKey: "id" }),
          REBUILD_TIMEOUT_MS,
        );
      }
      await waitForSuccess(
        client.swapIndexes([{ indexes: [PRODUCT_INDEX_UID, PRODUCT_REBUILD_INDEX_UID] }]),
        REBUILD_TIMEOUT_MS,
      );
      await client.deleteIndexIfExists(PRODUCT_REBUILD_INDEX_UID);
    },

    async search(request: ProductSearchRequest, signal) {
      const raw = await products.search(
        request.text,
        {
          attributesToRetrieve: ["id"],
          facets: ["categorySlugs", "tagSlugs"],
          filter: request.filter,
          hitsPerPage: request.pageSize,
          page: request.page,
          sort: request.sort,
        },
        { signal },
      );
      const parsed = productSearchResponseSchema.parse(raw);

      return {
        facets: {
          categories: parsed.facetDistribution.categorySlugs,
          tags: parsed.facetDistribution.tagSlugs,
        },
        ids: parsed.hits.map((hit) => hit.id),
        totalHits: parsed.totalHits,
      };
    },

    async settingsDrifted() {
      if (!(await indexExists(PRODUCT_INDEX_UID))) return true;
      const actual = comparableSettings(await products.getSettings());
      const expected = comparableSettings(PRODUCT_INDEX_SETTINGS);

      return !isDeepStrictEqual(actual, expected);
    },

    async upsert(documents) {
      if (documents.length === 0) return;
      await waitForSuccess(products.addDocuments(documents, { primaryKey: "id" }), WRITE_TIMEOUT_MS);
    },
  };
}
