import { categoryEntity, productEntity, productVariantEntity } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors, moneyAmountSchema, pageNumberSchema, pageSizeSchema } from "../../shared/lib/index";
import {
  brandProjectionSchema,
  categoryProjectionSchema,
  productCardSchema,
  productPageSchema,
  productSortSchema,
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
    output: productPageSchema,
  }),
  listStorefrontFacets: operation({
    input: z.object({}),
    output: z.object({
      /** Only brands of published products, with the number of these products. */
      brands: z.array(brandProjectionSchema.pick({ slug: true, title: true, }).extend({
        count: z.number().int()
          .positive(),
      })),
      categories: z.array(categoryProjectionSchema),
      /** At least one published product has a sale active now and stock; only then the shop offers the on-sale filter. */
      hasSale: z.boolean(),
      priceRange: z.object({
        maximumPrice: moneyAmountSchema,
        minimumPrice: moneyAmountSchema,
      }).nullable(),
      tags: z.array(tagProjectionSchema),
    }),
  }),
  listStorefrontProducts: operation({
    input: z.object({
      brands: z.array(z.string().min(1)).max(20)
        .default([]),
      category: categoryEntity.fields.slug.schema.optional(),
      /** At least one active variant with stock. */
      inStock: z.boolean().default(false),
      maximumPrice: moneyAmountSchema.optional(),
      minimumPrice: moneyAmountSchema.optional(),
      /** At least one active variant with stock and a sale active now. */
      onSale: z.boolean().default(false),
      page: pageNumberSchema,
      pageSize: pageSizeSchema,
      query: z.string().trim()
        .max(200)
        .optional(),
      sort: productSortSchema.default("newest"),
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
