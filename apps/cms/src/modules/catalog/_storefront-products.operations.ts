import { currentCmsLogger } from "@/shared/lib";

import type { ProductIndexPort, ProductSearchRequest } from "../search";
import type { CatalogHandlers } from "./product.types";

import { productIndex, toProductSearchRequest } from "../search";
import { findListedProducts } from "./_listing-query.service";
import { loadProductCards } from "./_product-cards.service";

type ListStorefrontProductsArgs = Parameters<CatalogHandlers["listStorefrontProducts"]>[0];

async function listFromPostgres({ input, req, }: ListStorefrontProductsArgs, now: Date) {
  const { ids, totalItems, } = await findListedProducts(req, input, now);

  return {
    facets: null,
    items: await loadProductCards(req, ids, now),
    page: input.page,
    pageSize: input.pageSize,
    totalItems,
    totalPages: Math.ceil(totalItems / input.pageSize),
  };
}

const SEARCH_TIMEOUT_MS = 800;

/** Rejects when `signal` aborts, so an index call that ignores the signal still ends. */
function abortion(signal: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true, });
  });
}

/** Which step of the index path failed: the index call, or the Postgres rehydration after it. */
type IndexStage = "hydrate_failed" | "index_unavailable";

async function listFromIndex(
  { input, req, }: ListStorefrontProductsArgs,
  searchRequest: ProductSearchRequest,
  index: ProductIndexPort,
  now: Date,
  onStage: (stage: IndexStage) => void,
) {
  const signal = AbortSignal.timeout(SEARCH_TIMEOUT_MS);
  const searched = await Promise.race([index.search(searchRequest, signal), abortion(signal)]);

  onStage("hydrate_failed");

  return {
    facets: searched.facets,
    items: await loadProductCards(req, searched.ids, now),
    page: input.page,
    pageSize: input.pageSize,
    totalItems: searched.totalHits,
    totalPages: Math.ceil(searched.totalHits / input.pageSize),
  };
}

/**
 * Text queries go to Meilisearch; everything else, and any index failure, runs
 * the Postgres path. `getIndex` and `clock` are the test seams.
 */
export function createListStorefrontProductsHandler(
  getIndex: () => ProductIndexPort | null,
  clock: () => Date = () => new Date(),
): CatalogHandlers["listStorefrontProducts"] {
  return async (args) => {
    const now = clock();
    const searchRequest = toProductSearchRequest(args.input);
    const index = searchRequest === null ? null : getIndex();

    if (searchRequest === null || index === null) return listFromPostgres(args, now);
    const startedAt = Date.now();
    let stage: IndexStage = "index_unavailable";

    try {
      return await listFromIndex(args, searchRequest, index, now, (next) => {
        stage = next;
      });
    } catch (error) {
      // The query text is never logged: it is user input.
      currentCmsLogger("catalog").warn({
        durationMs: Date.now() - startedAt,
        errorName: error instanceof Error ? error.name : "UnknownError",
        event: "catalog.search.fallback",
        reason: stage,
      }, "Search index path failed; answered from Postgres");

      return listFromPostgres(args, now);
    }
  };
}

export const listStorefrontProductsHandler = createListStorefrontProductsHandler(productIndex);
