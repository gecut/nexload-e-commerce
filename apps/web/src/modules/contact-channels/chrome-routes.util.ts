const checkoutFlowPattern = /^\/(?:checkout|payment)(?:\/|$)/;
const filterBarPattern = /^\/shop(?:\/c\/[^/]+(?:\/page\/[^/]+)?)?\/?$/;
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

/** Catalog listings (the shop, a category, its pages), whose floating filter bar the FAB must sit above. */
export function hasMobileFilterBar(pathname: string): boolean {
  return filterBarPattern.test(pathname);
}
