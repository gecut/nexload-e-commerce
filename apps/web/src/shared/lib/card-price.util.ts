import { saleDiscountPercent } from "@repo/contracts/product-pricing";

import type { CardPrices } from "./card-prices.hook.client";

export type CardPrice = {
  /** The unit price the card leads with. */
  amount: number;
  /** The normal price of the same variant, struck through while its sale gives `amount`. */
  baseAmount: null | number;
  /** «از» when the variants have a price range. */
  prefix: "از" | null;
};

/** The price a product card shows for `quantity` units, or null for a product without a variant to sell. */
export function cardPrice(prices: CardPrices, quantity = 1): CardPrice | null {
  // A sale may give a product away; without a normal price behind it, zero means nothing is for sale.
  if (prices.maximumPrice === 0 && prices.basePrice === null) return null;
  const reached = prices.quantityPrices.findLast((price) => price.minimumQuantity <= quantity);
  const amount = reached?.unitPrice ?? prices.minimumPrice;

  return {
    amount,
    // A quantity price can belong to another variant, so its normal price is not known here.
    baseAmount: amount === prices.minimumPrice ? prices.basePrice : null,
    prefix: prices.minimumPrice === prices.maximumPrice ? null : "از",
  };
}

/** The words of the discount chip; «تا» when the card's own price has another discount than the largest one. */
export function cardDiscount(prices: CardPrices): null | { isUpTo: boolean; percent: number } {
  const percent = prices.discountPercent;

  if (percent === null) return null;
  const shown = prices.basePrice === null ? null : saleDiscountPercent(prices.basePrice, prices.minimumPrice);

  return { isUpTo: shown !== percent, percent };
}
