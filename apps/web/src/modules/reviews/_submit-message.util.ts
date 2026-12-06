import type { StatusMessageState } from "@/shared/ui";

import type { ReviewItem } from "./_api.types";

/**
 * The success message after a review is submitted. `reviews.submit` does not return the moderation
 * status, so a review found in the refreshed first page was published; one not found, or a refresh
 * that failed (`null`), waits for moderation.
 */
export function reviewSubmitMessage(
  submittedId: ReviewItem["id"],
  refreshedItems: readonly Pick<ReviewItem, "id">[] | null,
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
