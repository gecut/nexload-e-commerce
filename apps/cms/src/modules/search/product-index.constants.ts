import type { Settings } from "meilisearch";

export const PRODUCT_INDEX_UID = "products";
export const PRODUCT_REBUILD_INDEX_UID = "products_rebuild";

export const PRODUCT_INDEX_SETTINGS = {
  faceting: { maxValuesPerFacet: 100 },
  filterableAttributes: ["categorySlugs", "tagSlugs", "brandSlug", "prices", "inStock", "onSale"],
  localizedAttributes: [{ attributePatterns: ["title", "searchText"], locales: ["pes"] }],
  pagination: { maxTotalHits: 1000 },
  rankingRules: ["words", "typo", "proximity", "attribute", "sort", "exactness", "createdAt:desc"],
  searchableAttributes: ["title", "searchText", "skus"],
  sortableAttributes: ["createdAt", "minPrice", "salesScore"],
  // Persian product words are often 4 letters; the default (5) gives them no typo tolerance.
  typoTolerance: { minWordSizeForTypos: { oneTypo: 4, twoTypos: 8 } },
} satisfies Settings;
