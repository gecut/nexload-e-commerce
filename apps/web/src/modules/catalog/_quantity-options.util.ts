export type QuantityOption = {
  /** The threshold: from this many units on. */
  quantity: number;
  /** The largest saving any listed product reaches at this threshold, in whole percent. */
  savingPercent: number;
};

type PricedItem = {
  prices: {
    minimumPrice: number;
    quantityPrices: readonly { minimumQuantity: number; unitPrice: number }[];
  };
};

/** The quantity thresholds of the listed products, ascending, each with the best saving it really gives. */
export function quantityOptions(items: readonly PricedItem[]): QuantityOption[] {
  const best = new Map<number, number>();

  for (const { prices } of items) {
    if (prices.minimumPrice <= 0) continue;
    for (const price of prices.quantityPrices) {
      const saving = Math.floor(((prices.minimumPrice - price.unitPrice) * 100) / prices.minimumPrice);

      best.set(price.minimumQuantity, Math.max(best.get(price.minimumQuantity) ?? 0, saving));
    }
  }

  return [...best]
    .map(([quantity, savingPercent]) => ({ quantity, savingPercent }))
    .sort((left, right) => left.quantity - right.quantity);
}

/** The threshold that a count reaches: between two of them it has the price of the lower one. */
export function reachedQuantity(options: ReadonlyArray<Pick<QuantityOption, "quantity">>, quantity: number): number {
  return options.findLast((option) => option.quantity <= quantity)?.quantity ?? 1;
}
