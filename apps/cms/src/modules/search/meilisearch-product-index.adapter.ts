import {
  type EnqueuedTaskPromise,
  Meilisearch,
  MeilisearchApiError,
} from "meilisearch";

import type { ProductSearchDocument } from "./product-document.mapper";
import type { ProductIndexPort, ProductSearchRequest } from "./product-index.types";

import { productSearchResponseSchema } from "./meilisearch-response.schema";
import {
  PRODUCT_INDEX_SETTINGS,
  PRODUCT_INDEX_UID,
  PRODUCT_REBUILD_INDEX_UID,
} from "./product-index.constants";
import { settingsDiffer } from "./settings-drift.util";

const WRITE_TIMEOUT_MS = 10_000;
/**
 * Bounds every HTTP request, so a connection that never answers cannot hold
 * the sync lock. Task waits poll with short requests and keep their own limits.
 */
const REQUEST_TIMEOUT_MS = 5_000;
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

/**
 * `indexUid` defaults to the production index; the rebuild index is derived from
 * it. Tests pass a random uid so they never touch the real index, and may
 * shorten `requestTimeoutMs`.
 */
export function createMeilisearchProductIndex(
  url: string,
  apiKey: string,
  options: { indexUid?: string; requestTimeoutMs?: number } = {},
): ProductIndexPort {
  const indexUid = options.indexUid ?? PRODUCT_INDEX_UID;
  const rebuildUid = options.indexUid === undefined ? PRODUCT_REBUILD_INDEX_UID : `${indexUid}_rebuild`;
  const client = new Meilisearch({ apiKey, host: url, timeout: options.requestTimeoutMs ?? REQUEST_TIMEOUT_MS });
  const products = client.index<ProductSearchDocument>(indexUid);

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
      await client.deleteIndexIfExists(rebuildUid);
      await waitForSuccess(
        client.createIndex(rebuildUid, { primaryKey: "id" }),
        REBUILD_TIMEOUT_MS,
      );
      const rebuild = client.index<ProductSearchDocument>(rebuildUid);
      await waitForSuccess(rebuild.updateSettings(PRODUCT_INDEX_SETTINGS), REBUILD_TIMEOUT_MS);
      for await (const batch of batches) {
        if (batch.length === 0) continue;
        await waitForSuccess(rebuild.addDocuments(batch, { primaryKey: "id" }), REBUILD_TIMEOUT_MS);
      }
      // A swap needs both indexes to exist.
      if (!(await indexExists(indexUid))) {
        await waitForSuccess(
          client.createIndex(indexUid, { primaryKey: "id" }),
          REBUILD_TIMEOUT_MS,
        );
      }
      await waitForSuccess(
        client.swapIndexes([{ indexes: [indexUid, rebuildUid] }]),
        REBUILD_TIMEOUT_MS,
      );
      await client.deleteIndexIfExists(rebuildUid);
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
      if (!(await indexExists(indexUid))) return true;

      return settingsDiffer(await products.getSettings(), PRODUCT_INDEX_SETTINGS);
    },

    async upsert(documents) {
      if (documents.length === 0) return;
      await waitForSuccess(products.addDocuments(documents, { primaryKey: "id" }), WRITE_TIMEOUT_MS);
    },
  };
}
