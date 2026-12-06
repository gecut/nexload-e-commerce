import { ORPCError } from "@orpc/client";

import { readableApiError } from "@/shared/lib/api.client";

/** Where a failed preview's text goes: under the discount field or into the page message. */
export type PreviewFailure = { target: "discount" | "page"; text: string };

/**
 * A preview that tries a new discount code answers CONFLICT (DISCOUNT_NOT_FOUND) or NOT_FOUND for a code
 * that does not exist; that is the field's error, not the page's. Any other failure keeps the page message.
 */
export function previewFailure(error: unknown, { isNewDiscountCode }: { isNewDiscountCode: boolean }): PreviewFailure {
  const rejectsCode =
    isNewDiscountCode &&
    error instanceof ORPCError &&
    error.defined &&
    (error.code === "CONFLICT" || error.code === "NOT_FOUND");

  return rejectsCode
    ? { target: "discount", text: "این کد تخفیف معتبر نیست." }
    : { target: "page", text: readableApiError(error) };
}
