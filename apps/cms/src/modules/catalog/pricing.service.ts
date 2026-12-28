import type { ProductPricingQuote } from "@repo/schema";

import { quoteVariantPricing, toVariantSale } from "@repo/schema";

import type { ProductVariant } from "../../generated/payload-types";

export type VariantLine = {
  quantity: number
  variant: Pick<ProductVariant, "id" | "price" | "pricingTiers" | "saleFrom" | "salePrice" | "saleUntil">
};

/**
 * What the lines cost at `now`. A request takes `now` once and prices everything with it. The sale fields are hidden
 * from anonymous reads, so a public reader loads the variants with `overrideAccess: true`.
 */
export function quoteVariantLines(lines: VariantLine[], now: Date): ProductPricingQuote {
  return quoteVariantPricing(lines.map(({ quantity, variant, }) => ({
    baseUnitPrice: variant.price,
    pricingTiers: variant.pricingTiers ?? [],
    quantity,
    sale: toVariantSale(variant),
    variantId: variant.id,
  })), now);
}
