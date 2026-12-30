import { legalPageKeys } from "@repo/schema/content/legal-pages";

import { rejectReservedSlugs } from "@/shared/lib";

/** The first part of an address, next to the static routes of the storefront. */
export const rejectReservedPageSlug = rejectReservedSlugs([
  "shop",
  "blogs",
  "cart",
  "checkout",
  "contact",
  "cooperation",
  "payment",
  "preview",
  "profile",
  "auth",
  ...legalPageKeys,
  "api",
  "media",
],);

/** After `/blogs/`: the search and the numbered pages of the list. */
export const rejectReservedArticleSlug = rejectReservedSlugs(["results", "page",],);
