/**
 * Marks where focus goes when the cart drawer closes and the element that
 * opened it is gone (the add-to-cart button is replaced by the in-cart
 * controls once the item is added).
 *
 * - `replacement`: the control that took the opener's place.
 * - `trigger`: the header cart button, the last resort.
 */
export const cartFocusReturnAttribute = "data-cart-focus-return";

export type CartFocusReturnRole = "replacement" | "trigger";

/** Spread onto a control to mark it as a focus-return target for the cart drawer. */
export function cartFocusReturnProps(role: CartFocusReturnRole) {
  return { [cartFocusReturnAttribute]: role } as const;
}

type FocusCandidate = {
  getClientRects(): { length: number };
  isConnected: boolean;
};

type FocusScope<T extends FocusCandidate> = {
  querySelectorAll(selector: string): Iterable<T>;
};

function firstVisible<T extends FocusCandidate>(
  scope: FocusScope<T>,
  role: CartFocusReturnRole,
): T | null {
  for (const element of scope.querySelectorAll(
    `[${cartFocusReturnAttribute}="${role}"]`,
  )) {
    if (element.getClientRects().length > 0) return element;
  }

  return null;
}

/**
 * The element the cart drawer returns focus to on close. The opener wins
 * while it is still in the document; otherwise the visible replacement, then
 * the visible header cart button. `true` keeps the drawer's default.
 */
export function resolveCartFocusReturn<T extends FocusCandidate>(
  opener: T | null,
  scope: FocusScope<T>,
): T | true {
  if (opener?.isConnected) return opener;

  return (
    firstVisible(scope, "replacement") ?? firstVisible(scope, "trigger") ?? true
  );
}
