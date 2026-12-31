import { oc } from "@orpc/contract";
import { productEntity } from "@repo/schema";
import * as z from "zod";

import { pageInputSchema } from "../../shared/lib/index";
import { productCardSchema, productPageSchema, productSortSchema, storefrontFacetsSchema } from "./projection.schema";

/** A yes-or-no filter. A query string carries it as text; `z.coerce` would read the text "false" as true. */
const queryFlagSchema = z.union([z.boolean(), z.stringbool()]).default(false);

const queryPriceSchema = z.coerce.number().int()
  .nonnegative()
  .optional();

export const catalogApiContract = {
  detail: oc.route({ method: "GET", path: "/catalog/products/{slug}", })
    .input(z.object({ slug: productEntity.fields.slug.schema, }))
    .output(productPageSchema),
  listing: oc.route({ method: "GET", path: "/catalog/products", })
    .input(pageInputSchema.extend({
      brands: z.array(z.string().min(1)).max(20)
        .default([]),
      category: z.string().optional(),
      inStock: queryFlagSchema,
      maximumPrice: queryPriceSchema,
      minimumPrice: queryPriceSchema,
      onSale: queryFlagSchema,
      query: z.string().trim()
        .max(200)
        .optional(),
      sort: productSortSchema.default("newest"),
      tags: z.array(z.string()).max(20)
        .default([]),
    }))
    .output(z.object({
      facets: storefrontFacetsSchema.nullable(),
      items: z.array(productCardSchema),
      page: z.number().int()
        .positive(),
      pageSize: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
};
