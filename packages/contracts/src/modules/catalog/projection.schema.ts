import {
  categoryEntity,
  mediaEntity,
  pricingSnapshotFields,
  productEntity,
  productVariantEntity,
  tagEntity,
  variantPricingTierFields
} from "@repo/schema";
import { z } from "zod";

import { isoTimestampSchema, moneyAmountSchema } from "../../shared/lib/index";
import { ratingSummarySchema } from "../reviews/index";

export const variantPricingTierProjectionSchema = z.object({
  discountBasisPoints: variantPricingTierFields.discountBasisPoints.schema,
  minimumQuantity: variantPricingTierFields.minimumQuantity.schema,
});

export const productPricingTierProjectionSchema = variantPricingTierProjectionSchema.extend({
  unitPrice: z.number().int()
    .nonnegative(),
});

export const pricingSnapshotSchema = z.object({
  baseUnitPrice: pricingSnapshotFields.baseUnitPrice.schema,
  effectiveUnitPrice: pricingSnapshotFields.effectiveUnitPrice.schema,
  discountBasisPoints: pricingSnapshotFields.discountBasisPoints.schema.optional(),
  minimumQuantity: pricingSnapshotFields.minimumQuantity.schema.optional(),
  source: pricingSnapshotFields.source.schema,
});

export const mediaProjectionSchema = z.object({
  alt: mediaEntity.fields.alt.schema,
  cardUrl: z.url()
    .nullable()
    .optional(),
  height: z.number().int()
    .positive()
    .nullable(),
  id: mediaEntity.idSchema,
  largeUrl: z.url()
    .nullable()
    .optional(),
  thumbnailUrl: z.url()
    .nullable()
    .optional(),
  url: z.url(),
  width: z.number().int()
    .positive()
    .nullable(),
});

/** The lowest unit price a product reaches from `minimumQuantity` units on, across its active variants. */
const productQuantityPriceSchema = z.object({
  minimumQuantity: variantPricingTierFields.minimumQuantity.schema,
  unitPrice: moneyAmountSchema,
});

export const productCardSchema = z.object({
  createdAt: isoTimestampSchema,
  hasTierPricing: z.boolean(),
  hoverImage: mediaProjectionSchema.nullable(),
  id: productEntity.idSchema,
  image: mediaProjectionSchema.nullable(),
  maximumPrice: moneyAmountSchema,
  minimumPrice: moneyAmountSchema,
  minimumTierPrice: moneyAmountSchema.nullable(),
  quantityPrices: z.array(productQuantityPriceSchema),
  rating: ratingSummarySchema.nullable(),
  slug: productEntity.fields.slug.schema,
  title: productEntity.fields.title.schema,
});

export const categoryProjectionSchema = z.object({
  description: categoryEntity.fields.description.schema,
  id: categoryEntity.idSchema,
  image: mediaProjectionSchema.nullable(),
  // Null for a top-level category; the storefront builds the two-level tree from it.
  parentId: categoryEntity.idSchema.nullable(),
  showOnHome: z.boolean(),
  slug: categoryEntity.fields.slug.schema,
  title: categoryEntity.fields.title.schema,
});

export const tagProjectionSchema = z.object({
  group: tagEntity.fields.group.schema,
  id: tagEntity.idSchema,
  slug: tagEntity.fields.slug.schema,
  title: tagEntity.fields.title.schema,
});

export const productVariantProjectionSchema = z.object({
  active: productVariantEntity.fields.active.schema,
  compareAtPrice: productVariantEntity.fields.compareAtPrice.schema.optional(),
  id: productVariantEntity.idSchema,
  price: moneyAmountSchema,
  pricingTiers: z.array(productPricingTierProjectionSchema),
  sku: productVariantEntity.fields.sku.schema,
  stockQuantity: productVariantEntity.fields.stockQuantity.schema,
  title: productVariantEntity.fields.title.schema,
});

const facetCountsSchema = z.record(z.string(), z.number().int().nonnegative());

export const storefrontFacetsSchema = z.object({
  categories: facetCountsSchema,
  tags: facetCountsSchema,
});

export type StorefrontFacets = z.infer<typeof storefrontFacetsSchema>;
