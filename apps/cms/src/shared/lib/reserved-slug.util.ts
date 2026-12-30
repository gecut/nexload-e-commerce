import type { CollectionBeforeValidateHook } from "payload";

import { APIError } from "payload";

/**
 * Refuses a document whose slug a route of the storefront owns: nobody could open its page. Existing rows stay readable
 * and fail on their next save.
 */
export function rejectReservedSlugs(reserved: readonly string[]): CollectionBeforeValidateHook {
  const slugs = new Set(reserved);

  return ({ data }) => {
    const slug: unknown = data?.slug;

    if (typeof slug === "string" && slugs.has(slug.trim().toLowerCase())) {
      throw new APIError("این لینک برای یکی از صفحه‌های اصلی سایت است. لینک دیگری وارد کنید.", 400);
    }

    return data;
  };
}
