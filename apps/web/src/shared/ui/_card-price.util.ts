export type CardQuantityPrice = { minimumQuantity: number; unitPrice: number };

export type CardPriceInput = {
  maximumPrice: number;
  minimumPrice: number;
  quantityPrices: readonly CardQuantityPrice[];
};

export type CardPrice = {
  /** The unit price the card leads with. */
  amount: number;
  /** The single-unit price, struck through, when a quantity price replaced it. */
  baseAmount: number | null;
  /** The cheapest quantity price above the one shown: the reason to buy more. */
  nextTier: CardQuantityPrice | null;
  /** «از» when the variants have a price range. */
  prefix: "از" | null;
  /** The quantity price shown, when the visitor's quantity reached one. */
  tier: CardQuantityPrice | null;
};

/** The price a product card shows for `quantity` units: the entry price, or the quantity price that quantity reaches. */
export function cardPrice(card: CardPriceInput, quantity = 1): CardPrice {
  const tier =
    card.quantityPrices.findLast(
      (price) => price.minimumQuantity <= quantity,
    ) ?? null;
  const deepest = card.quantityPrices.at(-1) ?? null;

  return {
    amount: tier?.unitPrice ?? card.minimumPrice,
    baseAmount: tier ? card.minimumPrice : null,
    nextTier: deepest && deepest !== tier ? deepest : null,
    prefix: card.minimumPrice !== card.maximumPrice ? "از" : null,
    tier,
  };
}
