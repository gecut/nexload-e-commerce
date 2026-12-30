import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { reviewsPageSize } from "@/shared/lib";
import { cms } from "@/shared/lib/server";

import type { ReviewPage } from "./_api.types";

/** A page of published reviews. A failure propagates, so that the product page keeps its last good version. */
export async function loadProductReviews(productId: number | string, page: number): Promise<ReviewPage> {
  "use cache";

  cacheLife("catalog");
  cacheTag(CACHE_TAGS.storefront, CACHE_TAGS.reviews(productId));

  return cms.operations.reviews.listForProduct({ page, pageSize: reviewsPageSize, productId });
}
