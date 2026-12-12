const checkoutFlowPattern = /^\/(?:checkout|payment)(?:\/|$)/;

/** The checkout and payment pages, where the banner and the FAB stay hidden. */
export function isCheckoutFlowPath(pathname: string): boolean {
  return checkoutFlowPattern.test(pathname);
}
