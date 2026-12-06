import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

export type ReviewPage = InferContractRouterOutputs<ApiContract>["reviews"]["list"];
export type ReviewItem = ReviewPage["items"][number];
export type ReviewRating = ReviewPage["rating"];
