import {
  brandEntity,
  categoryEntity,
  mediaEntity,
  pricingSnapshotFields,
  productEntity,
  productVariantEntity,
  tagEntity,
  variantPricingTierFields
} from "@repo/schema";
import * as z from "zod";

import { isoTimestampSchema, moneyAmountSchema } from "../../shared/lib/index";
import { ratingSummarySchema } from "../reviews/index";

export const variantPricingTierProjectionSchema = z.object({
  discountBasisPoints: variantPricingTierFields.discountBasisPoints.schema,
  minimumQuantity: variantPricingTierFields.minimumQuantity.schema,
});

export const productPricingTierProjectionSchema = variantPricingTierProjectionSchema.extend({
  /** The tier price from the normal price, whatever sale is active: the page compares the two and shows the lower. */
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

/** The lowest unit price a product reaches from `minimumQuantity` units on, across its active variants, sales included. */
const productQuantityPriceSchema = z.object({
  minimumQuantity: variantPricingTierFields.minimumQuantity.schema,
  unitPrice: moneyAmountSchema,
});

const cardPricesSchema = z.object({
  /** The normal price of the cheapest variant while its sale is active; else null, and no price is struck through. */
  basePrice: moneyAmountSchema.nullable(),
  /** The largest active sale among the active variants, from `saleDiscountPercent`. */
  discountPercent: z.number().int()
    .min(1)
    .max(100)
    .nullable(),
  maximumPrice: moneyAmountSchema,
  minimumPrice: moneyAmountSchema,
  /** The lowest tier price from the normal prices; it looks at no sale, so it can be above `minimumPrice`. */
  minimumTierPrice: moneyAmountSchema.nullable(),
  quantityPrices: z.array(productQuantityPriceSchema),
});

export const brandProjectionSchema = z.object({
  id: brandEntity.idSchema,
  logo: mediaProjectionSchema.nullable(),
  slug: brandEntity.fields.slug.schema,
  title: brandEntity.fields.title.schema,
});

export const productCardSchema = z.object({
  brand: brandProjectionSchema.pick({ slug: true, title: true, }).nullable(),
  createdAt: isoTimestampSchema,
  hasTierPricing: z.boolean(),
  hoverImage: mediaProjectionSchema.nullable(),
  id: productEntity.idSchema,
  image: mediaProjectionSchema.nullable(),
  /** At least one active variant has stock. */
  inStock: z.boolean(),
  /** The prices from `at` on, when a sale of the product starts or ends within one hour; the card switches by itself. */
  priceChange: cardPricesSchema.extend({ at: isoTimestampSchema, }).nullable(),
  prices: cardPricesSchema,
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
  seoDescription: categoryEntity.fields.seoDescription.schema,
  seoTitle: categoryEntity.fields.seoTitle.schema,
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
  id: productVariantEntity.idSchema,
  price: moneyAmountSchema,
  pricingTiers: z.array(productPricingTierProjectionSchema),
  /** The sale, only while it is active or when it starts within one hour, so a later sale stays secret. */
  sale: z.object({
    /** The first moment without the sale price. */
    endsAt: isoTimestampSchema,
    price: moneyAmountSchema,
    startsAt: isoTimestampSchema,
  }).nullable(),
  sku: productVariantEntity.fields.sku.schema,
  stockQuantity: productVariantEntity.fields.stockQuantity.schema,
  title: productVariantEntity.fields.title.schema,
});

/** The product page: the card, everything below it, and the server time that decided its prices. */
export const productPageSchema = productCardSchema.extend({
  /** The first render compares every sale with this time, so the server and the browser show the same price. */
  asOf: isoTimestampSchema,
  brand: brandProjectionSchema.nullable(),
  categories: z.array(categoryProjectionSchema),
  description: productEntity.fields.description.schema,
  gallery: z.array(mediaProjectionSchema),
  seoDescription: productEntity.fields.seoDescription.schema,
  seoTitle: productEntity.fields.seoTitle.schema,
  /** False while the shop cannot send the back-in-stock SMS. */
  stockAlertsOffered: z.boolean(),
  tags: z.array(tagProjectionSchema),
  variants: z.array(productVariantProjectionSchema),
});

export const productSortSchema = z.enum([
  "newest",
  "price-asc",
  "price-desc",
  "best-selling"
]);

const facetCountsSchema = z.record(z.string(), z.number().int().nonnegative());

export const storefrontFacetsSchema = z.object({
  categories: facetCountsSchema,
  tags: facetCountsSchema,
});

export type StorefrontFacets = z.infer<typeof storefrontFacetsSchema>;
