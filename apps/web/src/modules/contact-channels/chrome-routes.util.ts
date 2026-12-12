const checkoutFlowPattern = /^\/(?:checkout|payment)(?:\/|$)/;
const bottomBarPattern =
  /^\/(?:cart|custom-order)\/?$|^\/shop\/(?!c\/?$)[^/]+\/?$/;

/** The checkout and payment pages, where the banner and the FAB stay hidden. */
export function isCheckoutFlowPath(pathname: string): boolean {
  return checkoutFlowPattern.test(pathname);
}

/** Pages with a mobile bottom bar the FAB must sit above: cart, custom order, one product. */
export function hasMobileBottomBar(pathname: string): boolean {
  return bottomBarPattern.test(pathname);
}
