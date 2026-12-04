import { Forbidden, NotFound } from "payload";

/** Error messages of checkout that mean the cart, stock or discount does not allow the request now. */
export const CHECKOUT_CONFLICT_CODES: readonly string[] = [
  "ACTIVE_CART_NOT_FOUND",
  "EMPTY_CART",
  "INSUFFICIENT_STOCK",
  "SHIPPING_METHOD_INACTIVE",
  "CUSTOMER_PROFILE_INCOMPLETE",
  "DISCOUNT_USAGE_LIMIT",
  "DISCOUNT_CUSTOMER_LIMIT",
  "DISCOUNT_REJECTED",
  "DISCOUNT_NOT_FOUND",
];

export type CheckoutErrorKind = "conflict" | "forbidden" | "not-found" | "unknown";

/** The operation error a checkout failure maps to; `unknown` is re-thrown unchanged. */
export function classifyCheckoutError(error: unknown): CheckoutErrorKind {
  if (error instanceof NotFound) return "not-found";
  if (error instanceof Forbidden) return "forbidden";
  if (!(error instanceof Error)) return "unknown";
  if (CHECKOUT_CONFLICT_CODES.includes(error.message)) return "conflict";
  if (error.message === "ADDRESS_OWNER_MISMATCH") return "forbidden";

  return "unknown";
}
