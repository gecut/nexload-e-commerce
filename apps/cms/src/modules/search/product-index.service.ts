import { cmsEnv } from "@/shared/lib";

import type { ProductIndexPort } from "./product-index.types";

import { createMeilisearchProductIndex } from "./meilisearch-product-index.adapter";

let instance: ProductIndexPort | null = null;

/**
 * The shared product index, or `null` when search is not configured. Both the
 * URL and the key must be set: an empty key against a production Meilisearch
 * would answer 401 on every call, so that case counts as not configured.
 */
export function productIndex(): ProductIndexPort | null {
  if (cmsEnv.meilisearchUrl === "" || cmsEnv.meilisearchApiKey === "") return null;
  instance ??= createMeilisearchProductIndex(cmsEnv.meilisearchUrl, cmsEnv.meilisearchApiKey);

  return instance;
}
