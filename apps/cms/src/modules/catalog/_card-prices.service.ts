import { minimumVariantTierPrice, saleDiscountPercent, toVariantSale } from "@repo/schema";

import type { ProductVariant } from "../../generated/payload-types";

import { nextSaleBoundary } from "./_announced-sale.util";
import { quoteVariantLines } from "./pricing.service";

/**
 * The lowest unit price the product reaches at each tier threshold any variant defines.
 * A variant without a tier at that threshold still competes with its own best price there.
 */
function quantityPrices(variants: ProductVariant[], now: Date) {
  const thresholds = [...new Set(variants.flatMap((variant) => (
    (variant.pricingTiers ?? []).map((tier) => tier.minimumQuantity)
  )))].sort((left, right) => left - right);

  return thresholds.map((minimumQuantity) => ({
    minimumQuantity,
    unitPrice: Math.min(...quoteVariantLines(
      variants.map((variant) => ({ quantity: minimumQuantity, variant, })), now,
    ).lineQuotes.map((line) => line.effectiveUnitPrice)),
  }));
}

/** The prices of a card at `now`, from the active variants of its product. */
export function cardPrices(variants: ProductVariant[], now: Date) {
  const { lineQuotes, } = quoteVariantLines(variants.map((variant) => ({ quantity: 1, variant, })), now);
  const prices = lineQuotes.map((line) => line.effectiveUnitPrice);
  const minimumPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const onSale = lineQuotes.filter((line) => line.pricingSource === "sale");
  // Two variants may share the lowest price; the smaller normal price promises the least.
  const struckPrices = onSale.filter((line) => line.effectiveUnitPrice === minimumPrice).map((line) => line.baseUnitPrice);
  const percents = onSale.flatMap((line) => saleDiscountPercent(line.baseUnitPrice, line.effectiveUnitPrice) ?? []);
  const tierPrices = variants.flatMap((variant) => (
    minimumVariantTierPrice(variant.price, variant.pricingTiers ?? []) ?? []
  ));

  return {
    basePrice: struckPrices.length > 0 ? Math.min(...struckPrices) : null,
    discountPercent: percents.length > 0 ? Math.max(...percents) : null,
    maximumPrice: prices.length > 0 ? Math.max(...prices) : 0,
    minimumPrice,
    minimumTierPrice: tierPrices.length > 0 ? Math.min(...tierPrices) : null,
    quantityPrices: quantityPrices(variants, now),
  };
}

/** The prices from the next start or end of a sale on, when it comes within one hour of `now`. */
export function cardPriceChange(variants: ProductVariant[], now: Date) {
  const at = nextSaleBoundary(variants.map(toVariantSale), now);

  return at === null ? null : { ...cardPrices(variants, at), at: at.toISOString(), };
}
