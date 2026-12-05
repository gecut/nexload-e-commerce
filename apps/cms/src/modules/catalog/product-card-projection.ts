import { minimumVariantTierPrice } from "@repo/schema";

import type { Media, Product, ProductVariant } from "../../generated/payload-types";

import { ratingSummary } from "../reviews/review-aggregates";
import { toMedia } from "./media-projection";

export function toProductCard(
  product: Product,
  variants: ProductVariant[],
  image: Media | number | null | undefined,
  requestURL?: string,
) {
  const activeVariants = variants.filter((variant) => (
    variant.active !== false && typeof variant.price === "number"
  ));
  const prices = activeVariants.map((variant) => variant.price as number);
  const tierPrices = activeVariants.flatMap((variant) => {
    const price = minimumVariantTierPrice(
      variant.price as number,
      variant.pricingTiers ?? [],
    );

    return price === null ? [] : [price];
  });

  return {
    hasTierPricing: activeVariants.some((variant) => (variant.pricingTiers?.length ?? 0) > 0),
    id: product.id,
    image: toMedia(image, requestURL),
    maximumPrice: prices.length > 0 ? Math.max(...prices) : 0,
    minimumPrice: prices.length > 0 ? Math.min(...prices) : 0,
    minimumTierPrice: tierPrices.length > 0 ? Math.min(...tierPrices) : null,
    rating: ratingSummary(product.reviewCount, product.ratingSum),
    slug: product.slug,
    title: product.title,
  };
}

