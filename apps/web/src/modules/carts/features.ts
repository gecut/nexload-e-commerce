// The features of this module for other modules: no look, so a new design leaves them alone.
export type { CartOutcome } from "./_mutations.service";
export type { CartData } from "./_state.types";
export { CartProvider, useCart } from "./cart.provider.client";
export { type CartCheckoutLink, useCartCheckoutLink } from "./checkout-link.feature.client";
export { type DiscountAction, discountStep } from "./discount-step.util";
