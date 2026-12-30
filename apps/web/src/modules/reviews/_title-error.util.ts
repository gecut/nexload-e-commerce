import { formatNumber } from "@/shared/lib";

import { reviewBounds } from "./_bounds.constants";

/** The title field's error, or `undefined` when the title, which may be empty, can be submitted. */
export function reviewTitleError(title: string): string | undefined {
  return title.trim().length > reviewBounds.title.maxLength
    ? `عنوان دیدگاه حداکثر ${formatNumber(reviewBounds.title.maxLength)} نویسه است.`
    : undefined;
}
