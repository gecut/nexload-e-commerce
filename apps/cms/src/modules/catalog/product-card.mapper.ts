import { minimumVariantTierPrice, quoteVariantPricing } from "@repo/schema";

import { ratingSummary } from "@/modules/reviews";

import type { Product, ProductMedia, ProductVariant } from "../../generated/payload-types";

import { toMedia } from "./media.mapper";

type PricedVariant = ProductVariant & { price: number };

/**
 * The lowest unit price the product reaches at each tier threshold any active variant defines.
 * A variant without a tier at that threshold still competes with its own best price there.
 */
function quantityPrices(variants: PricedVariant[]) {
  const thresholds = [...new Set(variants.flatMap((variant) => (
    (variant.pricingTiers ?? []).map((tier) => tier.minimumQuantity)
  )))].sort((left, right) => left - right);

  return thresholds.map((minimumQuantity) => ({
    minimumQuantity,
    unitPrice: Math.min(...quoteVariantPricing(variants.map((variant) => ({
      baseUnitPrice: variant.price,
      pricingTiers: variant.pricingTiers ?? [],
      quantity: minimumQuantity,
      variantId: variant.id,
    }))).lineQuotes.map((line) => line.effectiveUnitPrice)),
  }));
}

/**
 * `media` holds the product's own media links. The primary one is the card image; the first other
 * one, in sort order, is the image a pointer hover reveals.
 */
export function toProductCard(
  product: Product,
  variants: ProductVariant[],
  media: ProductMedia[],
  requestURL?: string,
) {
  const activeVariants = variants.filter((variant): variant is PricedVariant => (
    variant.active !== false && typeof variant.price === "number"
  ));
  const prices = activeVariants.map((variant) => variant.price);
  const tierPrices = activeVariants.flatMap((variant) => {
    const price = minimumVariantTierPrice(variant.price, variant.pricingTiers ?? []);

    return price === null ? [] : [price];
  });
  const ordered = [...media].sort((left, right) => (left.sortOrder ?? 0) - (right.sortOrder ?? 0));
  const primary = ordered.find((item) => item.isPrimary === true);
  const secondary = ordered.find((item) => item !== primary);

  return {
    createdAt: product.createdAt,
    hasTierPricing: activeVariants.some((variant) => (variant.pricingTiers?.length ?? 0) > 0),
    hoverImage: primary && secondary ? toMedia(secondary.media, requestURL) : null,
    id: product.id,
    image: toMedia(primary?.media, requestURL),
    maximumPrice: prices.length > 0 ? Math.max(...prices) : 0,
    minimumPrice: prices.length > 0 ? Math.min(...prices) : 0,
    minimumTierPrice: tierPrices.length > 0 ? Math.min(...tierPrices) : null,
    quantityPrices: quantityPrices(activeVariants),
    rating: ratingSummary(product.reviewCount, product.ratingSum),
    slug: product.slug,
    title: product.title,
  };
}
