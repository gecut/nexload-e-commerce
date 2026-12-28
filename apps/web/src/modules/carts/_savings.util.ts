import type { CartItemData } from "./_state.service";

/** What the cart already takes off the normal prices, by its reason. */
export type CartSavings = { sale: number; tier: number };

/** The savings of all lines: a line saves through its sale or through its quantity, never through both. */
export function cartSavings(
  items: ReadonlyArray<Pick<CartItemData, "pricingSource" | "savingsAmount">>,
): CartSavings {
  const sumOf = (source: CartItemData["pricingSource"]) =>
    items
      .filter((item) => item.pricingSource === source)
      .reduce((sum, item) => sum + item.savingsAmount, 0);

  return { sale: sumOf("sale"), tier: sumOf("tier") };
}
