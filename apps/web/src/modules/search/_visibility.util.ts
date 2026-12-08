// `checkVisibility` is missing in Chrome before 105, Firefox before 106 and Safari before 17.4,
// which the app's browserslist still supports.
export type VisibilityTarget = Pick<Element, "getClientRects"> & { checkVisibility?: () => boolean };

/** Whether the element is rendered: an element under `display: none` (or inside one) has no layout box. */
export function isVisible(element: VisibilityTarget): boolean {
  return element.checkVisibility?.() ?? element.getClientRects().length > 0;
}
