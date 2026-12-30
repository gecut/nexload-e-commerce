import { rejectReservedSlugs } from "@/shared/lib";

/** After `/shop/`: the search and the filters, the numbered pages of the list, and the categories. */
export const rejectReservedProductSlug = rejectReservedSlugs(["results", "page", "c"]);
