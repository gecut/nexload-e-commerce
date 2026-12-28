import type { z } from "zod";

import { heroVariants } from "@repo/schema/content/home-sections";
import { defaultHomeSections } from "@repo/schema/content/home-sections-rules";

import { type homePageProjectionSchema, homeSectionProjectionSchema } from "./projection.schema";

/** The home page of a shop that never changed it: what a storefront draws while the CMS does not answer. */
export const defaultHomePage: z.output<typeof homePageProjectionSchema> = {
  bannerImage: null,
  heroVariant: heroVariants[0],
  sections: defaultHomeSections
    .filter(({ visible, }) => visible)
    .map((section) => homeSectionProjectionSchema.parse(section)),
};
