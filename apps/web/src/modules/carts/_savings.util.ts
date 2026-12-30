import type { CartData, CartItemData } from "./_state.types";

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

/** The money of the cart. A saving of 0 was not made. */
export type CartAmounts = CartSavings & {
  /** What the discount code takes off. */
  code: number;
  /** The lines at their normal prices. */
  normal: number;
  /** Without the cost of sending, which depends on the address. */
  payable: number;
  /** All savings together. */
  saved: number;
};

type PricedCart = Pick<CartData, "subtotal"> & { items: Parameters<typeof cartSavings>[0] };

/** `discountedSubtotal`: what the shop quoted for the cart with a discount code, or null without one. */
export function cartAmounts({ items, subtotal }: PricedCart, discountedSubtotal: null | number): CartAmounts {
  const { sale, tier } = cartSavings(items);
  const payable = discountedSubtotal ?? subtotal;
  const code = Math.max(0, subtotal - payable);

  return { code, normal: subtotal + sale + tier, payable, saved: sale + tier + code, sale, tier };
}
