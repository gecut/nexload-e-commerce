import type { StatusMessageState } from "@/shared/ui/status-message";

import type { Review } from "./_review-types";

/**
 * The success message after a review is submitted. `reviews.submit` does not return the moderation
 * status, so a review found in the refreshed first page was published; one not found, or a refresh
 * that failed (`null`), waits for moderation.
 */
export function reviewSubmitMessage(
  submittedId: Review["id"],
  refreshedItems: readonly Pick<Review, "id">[] | null,
): StatusMessageState {
  const published =
    refreshedItems?.some((item) => item.id === submittedId) ?? false;

  return {
    text: published
      ? "دیدگاه شما منتشر شد."
      : "دیدگاه ارزشمند شما با موفقیت ثبت شد و پس از بازبینی منتشر می‌شود.",
    tone: "success",
  };
}
