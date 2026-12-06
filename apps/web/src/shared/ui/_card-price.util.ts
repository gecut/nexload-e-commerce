export type CardPriceInput = {
  maximumPrice: number;
  minimumPrice: number;
  minimumTierPrice: number | null;
};

export type CardPrice = { amount: number; prefix: "از" | null };

/** The price a product card shows: always the entry price, with «از» when the product has a range. */
export function cardPrice(card: CardPriceInput): CardPrice {
  return {
    amount: card.minimumPrice,
    prefix: card.minimumPrice !== card.maximumPrice ? "از" : null,
  };
}
