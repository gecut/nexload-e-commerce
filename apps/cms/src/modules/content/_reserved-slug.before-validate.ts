import type { CollectionBeforeValidateHook } from "payload";

import { legalPageKeys } from "@repo/schema/content/legal-pages";
import { APIError } from "payload";

// Slugs that static storefront routes own; a CMS page with one of them would be unreachable.
export const RESERVED_PAGE_SLUGS = [
  "shop",
  "blogs",
  "cart",
  "checkout",
  "contact",
  "cooperation",
  "custom-order",
  "payment",
  "portfolio",
  "profile",
  "auth",
  ...legalPageKeys,
  "api",
  "media",
] as const;

const reservedSlugs: ReadonlySet<string> = new Set(RESERVED_PAGE_SLUGS,);

export function isReservedPageSlug(slug: string,): boolean {
  return reservedSlugs.has(slug.trim().toLowerCase(),);
}

// Rejects a page whose slug a static route owns. Existing rows stay readable and fail on their next save.
export const rejectReservedPageSlug: CollectionBeforeValidateHook = ({ data, },) => {
  const slug: unknown = data?.slug;

  if (typeof slug === "string" && isReservedPageSlug(slug,)) {
    throw new APIError("این لینک برای یکی از صفحه‌های اصلی سایت است. لینک دیگری وارد کنید.", 400,);
  }

  return data;
};
