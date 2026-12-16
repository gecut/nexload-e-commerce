import { oc } from "@orpc/contract";
import { productEntity } from "@repo/schema";
import { z } from "zod";

import { pageInputSchema } from "../../shared/lib/index";
import {
  categoryProjectionSchema,
  productCardSchema,
  productVariantProjectionSchema,
  storefrontFacetsSchema,
  tagProjectionSchema
} from "./projection.schema";

export const catalogApiContract = {
  detail: oc.route({ method: "GET", path: "/catalog/products/{slug}", })
    .input(z.object({ slug: productEntity.fields.slug.schema, }))
    .output(productCardSchema.extend({
      categories: z.array(categoryProjectionSchema),
      description: productEntity.fields.description.schema,
      gallery: z.array(z.object({
        alt: z.string(),
        height: z.number().nullable(),
        id: z.union([
          z.string(),
          z.number()
        ]),
        url: z.url(),
        width: z.number().nullable(),
      })),
      tags: z.array(tagProjectionSchema),
      variants: z.array(productVariantProjectionSchema),
    })),
  listing: oc.route({ method: "GET", path: "/catalog/products", })
    .input(pageInputSchema.extend({
      category: z.string().optional(),
      maximumPrice: z.number().int()
        .nonnegative()
        .optional(),
      minimumPrice: z.number().int()
        .nonnegative()
        .optional(),
      query: z.string().trim()
        .max(200)
        .optional(),
      sort: z.enum([
        "newest",
        "price-asc",
        "price-desc"
      ]).default("newest"),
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
