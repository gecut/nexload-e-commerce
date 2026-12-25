import { type PanelOperationsClient, panelOperationsClient } from "@/shared/lib/panel-operations.adapter";

type ReviewsClient = PanelOperationsClient["reviews"];

/** Records the decision on a review together with its person and time. */
export const moderateReview = (input: Parameters<ReviewsClient["moderate"]>[0]) => panelOperationsClient().reviews.moderate(input);
