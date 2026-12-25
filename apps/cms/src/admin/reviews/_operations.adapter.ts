import type { Review } from "@/generated/payload-types";

import { type PanelOperationsClient, panelOperationsClient } from "@/shared/lib/panel-operations.adapter";

type ReviewsClient = PanelOperationsClient["reviews"];

/** Records the decision on a review together with its person and time. */
export const moderateReview = (input: Parameters<ReviewsClient["moderate"]>[0]) => panelOperationsClient().reviews.moderate(input);

/** The review as it is stored now, in the shape in which the form holds it. */
export async function readReview(reviewId: number | string): Promise<Review> {
  const response = await fetch(`/api/reviews/${reviewId}?depth=0`, { credentials: "include" });

  if (!response.ok) throw new Error(`review ${reviewId} not read: ${response.status}`);

  return await response.json() as Review;
}
