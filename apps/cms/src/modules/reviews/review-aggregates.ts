import type { Review } from "../../generated/payload-types";

type ReviewStatus = NonNullable<Review["status"]>;

export type AggregateDelta = { count: -1 | 0 | 1; sum: number };

export type RatingSummary = { average: number; count: number };

function counted(status: ReviewStatus | null): 0 | 1 {
  return status === "approved" ? 1 : 0;
}

/** The change one review status move makes to the product's approved-review count and rating sum. */
export function aggregateDelta(
  previous: ReviewStatus | null,
  next: ReviewStatus,
  rating: number,
): AggregateDelta {
  const count = (counted(next) - counted(previous)) as AggregateDelta["count"];

  return { count, sum: count * rating, };
}

/** The public rating of a product: `null` without approved reviews, the average rounded to one decimal. */
export function ratingSummary(reviewCount: number, ratingSum: number): RatingSummary | null {
  if (reviewCount <= 0) return null;

  return { average: Math.round((ratingSum / reviewCount) * 10) / 10, count: reviewCount, };
}

/** The aggregates of a product without approved reviews; the generated product type requires both on create. */
export const EMPTY_REVIEW_AGGREGATES = { ratingSum: 0, reviewCount: 0, } as const;
