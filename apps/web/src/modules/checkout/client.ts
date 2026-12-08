// Client-safe entry point: the checkout pieces a second flow (the custom-order review) reuses.
export type {
  CheckoutAddressOption,
  CheckoutAddressOptionsProps,
} from "./_address-options.comp.client";
export { CheckoutAddressOptions } from "./_address-options.comp.client";
export { CheckoutLegalConsent } from "./_legal-consent.comp";
export type {
  CheckoutShippingOption,
  CheckoutShippingOptionsProps,
} from "./_shipping-options.comp.client";
export { CheckoutShippingOptions } from "./_shipping-options.comp.client";
