import { categoryEntity, productEntity, productVariantEntity } from "@repo/schema";
import { z } from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors, moneyAmountSchema, pageNumberSchema, pageSizeSchema } from "../../shared/lib/index";
import {
  categoryProjectionSchema,
  mediaProjectionSchema,
  productCardSchema,
  productVariantProjectionSchema,
  storefrontFacetsSchema,
  tagProjectionSchema
} from "./projection.schema";

export const catalogCmsContract = {
  createProductQuick: operation({
    errors: commerceOperationErrors,
    input: z.object({
      categoryIds: z.array(z.number().int()
        .positive()).min(1)
        .max(20),
      mediaIds: z.array(z.number().int()
        .positive()).max(20)
        .optional(),
      sku: productVariantEntity.fields.sku.schema,
      slug: productEntity.fields.slug.schema.optional(),
      slugLock: productEntity.fields.slugLock.schema.optional(),
      stockQuantity: productVariantEntity.fields.stockQuantity.schema,
      tagIds: z.array(z.number().int()
        .positive()).max(20)
        .optional(),
      price: moneyAmountSchema,
      title: productEntity.fields.title.schema,
    }),
    output: z.object({
      productId: productEntity.idSchema,
      status: z.literal("draft"),
      variantId: productVariantEntity.idSchema,
    }),
  }),
  getProductPage: operation({
    errors: commerceOperationErrors,
    input: z.object({ slug: productEntity.fields.slug.schema, }),
    output: productCardSchema.extend({
      categories: z.array(categoryProjectionSchema),
      description: productEntity.fields.description.schema,
      gallery: z.array(mediaProjectionSchema),
      tags: z.array(tagProjectionSchema),
      variants: z.array(productVariantProjectionSchema),
    }),
  }),
  listStorefrontFacets: operation({
    input: z.object({}),
    output: z.object({
      categories: z.array(categoryProjectionSchema),
      priceRange: z.object({
        maximumPrice: moneyAmountSchema,
        minimumPrice: moneyAmountSchema,
      }).nullable(),
      tags: z.array(tagProjectionSchema),
    }),
  }),
  listStorefrontProducts: operation({
    input: z.object({
      category: categoryEntity.fields.slug.schema.optional(),
      maximumPrice: moneyAmountSchema.optional(),
      minimumPrice: moneyAmountSchema.optional(),
      page: pageNumberSchema,
      pageSize: pageSizeSchema,
      query: z.string().trim()
        .max(200)
        .optional(),
      sort: z.enum([
        "newest",
        "price-asc",
        "price-desc"
      ]).default("newest"),
      tags: z.array(z.string().min(1)).max(20)
        .default([]),
    }),
    output: z.object({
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
    }),
  }),
  publishProduct: operation({
    errors: commerceOperationErrors,
    input: z.object({ productId: productEntity.idSchema, }),
    output: z.object({
      productId: productEntity.idSchema,
      status: z.literal("published"),
    }),
  }),
} as const satisfies CMSOperationsTree;
