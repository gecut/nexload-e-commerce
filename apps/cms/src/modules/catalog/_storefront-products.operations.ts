import type { Where } from "payload";

import { currentCmsLogger, relationId } from "@/shared/lib";

import type { ProductIndexPort, ProductSearchRequest } from "../search";
import type { CatalogHandlers } from "./product.types";

import { productIndex, toProductSearchRequest } from "../search";
import { loadProductCards, toProductCards } from "./_product-cards.service";
import { searchFilters } from "./_search-query.util";

type ListStorefrontProductsArgs = Parameters<CatalogHandlers["listStorefrontProducts"]>[0];

async function listFromPostgres({ input, req, }: ListStorefrontProductsArgs) {
  const filters: Where[] = [
    { status: { equals: "published", }, }
  ];

  filters.push(...searchFilters(input.query));
  const constrainedProductIds: number[][] = [];

  if (input.category) {
    const categories = await req.payload.find({
      collection: "categories",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: { slug: { equals: input.category, }, },
    });
    const category = categories.docs[0];

    if (!category) {
      return { facets: null, items: [], page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 0, };
    }
    // A parent category also lists the products filed only under its children.
    const children = await req.payload.find({
      collection: "categories",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      where: { parent: { equals: category.id, }, },
    });
    const links = await req.payload.find({
      collection: "product-categories",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      where: { category: { in: [category.id, ...children.docs.map((child) => child.id)], }, },
    });
    constrainedProductIds.push(links.docs.map((link) => relationId(link.product)));
  }

  if (input.tags.length > 0) {
    const requestedTags = [...new Set(input.tags)];
    const tags = await req.payload.find({
      collection: "tags",
      depth: 0,
      limit: requestedTags.length,
      overrideAccess: false,
      req,
      where: { slug: { in: requestedTags, }, },
    });

    if (tags.docs.length !== requestedTags.length) {
      return { facets: null, items: [], page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 0, };
    }
    const tagLinks = await req.payload.find({
      collection: "product-tags",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      where: { tag: { in: tags.docs.map((tag) => tag.id), }, },
    });
    const occurrences = new Map<number, number>();

    for (const link of tagLinks.docs) {
      const productId = relationId(link.product);
      occurrences.set(productId, (occurrences.get(productId) ?? 0) + 1);
    }
    constrainedProductIds.push(
      [...occurrences.entries()]
        .filter(([, count]) => count === tags.docs.length)
        .map(([productId]) => productId),
    );
  }

  const needsVariantQuery = input.minimumPrice != null
    || input.maximumPrice != null
    || input.sort !== "newest";
  let pricesByProduct = new Map<number, number[]>();

  if (needsVariantQuery) {
    const priceFilters: Where[] = [{ active: { equals: true, }, }];

    if (input.minimumPrice != null) {
      priceFilters.push({ price: { greater_than_equal: input.minimumPrice, }, });
    }
    if (input.maximumPrice != null) {
      priceFilters.push({ price: { less_than_equal: input.maximumPrice, }, });
    }
    const matchingVariants = await req.payload.find({
      collection: "product-variants",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      where: { and: priceFilters, },
    });
    pricesByProduct = matchingVariants.docs.reduce((result, variant) => {
      const productId = relationId(variant.product);
      const values = result.get(productId) ?? [];
      values.push(variant.price);
      result.set(productId, values);

      return result;
    }, new Map<number, number[]>());
    constrainedProductIds.push([...pricesByProduct.keys()]);
  }

  if (constrainedProductIds.length > 0) {
    const intersection = constrainedProductIds.reduce((current, ids) => {
      const allowed = new Set(ids);

      return current.filter((id) => allowed.has(id));
    });

    if (intersection.length === 0) {
      return { facets: null, items: [], page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 0, };
    }
    filters.push({ id: { in: intersection, }, });
  }

  const priceSort = input.sort === "price-asc" || input.sort === "price-desc";
  const result = await req.payload.find({
    collection: "products",
    depth: 0,
    overrideAccess: false,
    ...(priceSort
      ? { pagination: false as const }
      : { limit: input.pageSize, page: input.page }),
    req,
    sort: "-createdAt",
    where: { and: filters, },
  });
  const sortedProducts = priceSort
    ? [...result.docs].sort((left, right) => {
      const leftPrice = Math.min(...(pricesByProduct.get(left.id) ?? [0]));
      const rightPrice = Math.min(...(pricesByProduct.get(right.id) ?? [0]));

      return input.sort === "price-asc"
        ? leftPrice - rightPrice
        : rightPrice - leftPrice;
    })
    : result.docs;
  const pageStart = priceSort ? (input.page - 1) * input.pageSize : 0;
  const pageProducts = priceSort
    ? sortedProducts.slice(pageStart, pageStart + input.pageSize)
    : sortedProducts;

  return {
    facets: null,
    items: await toProductCards(req, pageProducts),
    page: input.page,
    pageSize: input.pageSize,
    totalItems: result.totalDocs,
    totalPages: Math.ceil(result.totalDocs / input.pageSize),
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
  onStage: (stage: IndexStage) => void,
) {
  const signal = AbortSignal.timeout(SEARCH_TIMEOUT_MS);
  const searched = await Promise.race([index.search(searchRequest, signal), abortion(signal)]);

  onStage("hydrate_failed");

  return {
    facets: searched.facets,
    items: await loadProductCards(req, searched.ids),
    page: input.page,
    pageSize: input.pageSize,
    totalItems: searched.totalHits,
    totalPages: Math.ceil(searched.totalHits / input.pageSize),
  };
}

/**
 * Text queries go to Meilisearch; everything else, and any index failure, runs
 * the Postgres path. `getIndex` is the test seam.
 */
export function createListStorefrontProductsHandler(
  getIndex: () => ProductIndexPort | null,
): CatalogHandlers["listStorefrontProducts"] {
  return async (args) => {
    const searchRequest = toProductSearchRequest(args.input);
    const index = searchRequest === null ? null : getIndex();

    if (searchRequest === null || index === null) return listFromPostgres(args);
    const startedAt = Date.now();
    let stage: IndexStage = "index_unavailable";

    try {
      return await listFromIndex(args, searchRequest, index, (next) => {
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

      return listFromPostgres(args);
    }
  };
}

export const listStorefrontProductsHandler = createListStorefrontProductsHandler(productIndex);
