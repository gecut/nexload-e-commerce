import type { CartItemData } from "./_state.service";

/** The next quantity break of a cart line: how many more units reach it and the discount it gives. */
export type NextTierHint = {
  /** The discount of the next tier, in whole percent of the normal unit price, never more than it gives. */
  discountPercent: number;
  /** A sale lowers the price now, so the text must say that the percent counts from the normal price. */
  isFromNormalPrice: boolean;
  /** Units to add before the next tier applies. */
  missingQuantity: number;
  /** The quantity that reaches the next tier. */
  targetQuantity: number;
};

/** The next tier of `item`, or `null` when the line has none ahead of its quantity. */
export function nextTierHint(
  item: Pick<CartItemData, "nextTier" | "pricingSource" | "quantity">,
): NextTierHint | null {
  const tier = item.nextTier;

  if (tier === null || tier.minimumQuantity <= item.quantity) return null;

  return {
    discountPercent: Math.floor(tier.discountBasisPoints / 100),
    isFromNormalPrice: item.pricingSource === "sale",
    missingQuantity: tier.minimumQuantity - item.quantity,
    targetQuantity: tier.minimumQuantity,
  };
}
