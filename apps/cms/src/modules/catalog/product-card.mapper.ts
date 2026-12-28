import { ratingSummary } from "@/modules/reviews";

import type { Brand, Product, ProductMedia, ProductVariant } from "../../generated/payload-types";

import { cardPriceChange, cardPrices } from "./_card-prices.service";
import { toMedia } from "./media.mapper";

type ProductCardInput = {
  brand: null | Pick<Brand, "slug" | "title">
  media: ProductMedia[]
  /** The time that decides the prices; one per request. */
  now: Date
  product: Product
  requestURL?: string
  /** Read with `overrideAccess: true`, otherwise their sales are missing. */
  variants: ProductVariant[]
};

/**
 * `media` holds the product's own media links. The primary one is the card image; the first other
 * one, in sort order, is the image a pointer hover reveals.
 */
export function toProductCard({ brand, media, now, product, requestURL, variants, }: ProductCardInput) {
  const activeVariants = variants.filter((variant) => variant.active !== false);
  const ordered = [...media].sort((left, right) => (left.sortOrder ?? 0) - (right.sortOrder ?? 0));
  const primary = ordered.find((item) => item.isPrimary === true);
  const secondary = ordered.find((item) => item !== primary);

  return {
    brand: brand && { slug: brand.slug, title: brand.title, },
    createdAt: product.createdAt,
    hasTierPricing: activeVariants.some((variant) => (variant.pricingTiers?.length ?? 0) > 0),
    hoverImage: primary && secondary ? toMedia(secondary.media, requestURL) : null,
    id: product.id,
    image: toMedia(primary?.media, requestURL),
    inStock: activeVariants.some((variant) => (variant.stockQuantity ?? 0) > 0),
    priceChange: cardPriceChange(activeVariants, now),
    prices: cardPrices(activeVariants, now),
    rating: ratingSummary(product.reviewCount, product.ratingSum),
    slug: product.slug,
    title: product.title,
  };
}
