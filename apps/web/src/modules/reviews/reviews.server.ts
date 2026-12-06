import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { reviewsPageSize } from "@/shared/lib";
import { cms, logWebError } from "@/shared/lib/server";

import type { ReviewPage } from "./_review-types";

/** A page of published reviews, or `null` when the CMS cannot answer; the product page still renders without them. */
export async function loadProductReviews(productId: number | string, page: number): Promise<ReviewPage | null> {
  "use cache";

  cacheLife("catalog");
  cacheTag(CACHE_TAGS.reviews(productId));

  const startedAt = performance.now();

  try {
    return await cms.operations.reviews.listForProduct({ page, pageSize: reviewsPageSize, productId });
  } catch (error) {
    // The shortest profile wins, so a transient failure is not kept for the catalog lifetime.
    cacheLife("volatile");
    logWebError(
      {
        component: "reviews",
        durationMs: Math.round(performance.now() - startedAt),
        event: "review.list.failed",
      },
      error,
      "Product reviews unavailable; rendering without them",
    );

    return null;
  }
}
