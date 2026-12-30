const checkoutFlowPattern = /^\/(?:checkout|payment)(?:\/|$)/;

/**
 * The checkout and payment pages, where the banner and the FAB stay hidden. An address that is not known yet (`null`)
 * belongs to a route with a parameter, and the checkout flow has none.
 */
export function isCheckoutFlowPath(pathname: string | null): boolean {
  return pathname !== null && checkoutFlowPattern.test(pathname);
}
