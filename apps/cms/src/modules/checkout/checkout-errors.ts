import { Forbidden, NotFound } from "payload";
import { match } from "ts-pattern";

import { isCMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { writeCmsError } from "../../shared/lib/logging.service";
import { classifyStockError } from "../catalog/stock-errors";

/** Error messages of checkout that mean the cart, shipping, profile or discount does not allow the request now. */
export const CHECKOUT_CONFLICT_CODES: readonly string[] = [
  "ACTIVE_CART_NOT_FOUND",
  "EMPTY_CART",
  "SHIPPING_METHOD_UNAVAILABLE",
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
  if (classifyStockError(error) === "conflict") return "conflict";
  if (!(error instanceof Error)) return "unknown";
  if (CHECKOUT_CONFLICT_CODES.includes(error.message)) return "conflict";
  if (error.message === "ADDRESS_OWNER_MISMATCH") return "forbidden";

  return "unknown";
}

type OperationErrorFactory = (options?: { cause?: unknown }) => unknown;

/** The defined-error factories of a checkout operation that checkout failures map to. */
export type CheckoutOperationErrors = {
  CONFLICT: OperationErrorFactory
  FORBIDDEN: OperationErrorFactory
  NOT_FOUND: OperationErrorFactory
};

/** The operation error for a checkout failure; an unknown error is returned unchanged to be re-thrown. */
export function checkoutOperationError(errors: CheckoutOperationErrors, error: unknown): unknown {
  return match(classifyCheckoutError(error))
    .with("conflict", () => errors.CONFLICT({ cause: error, }))
    .with("forbidden", () => errors.FORBIDDEN({ cause: error, }))
    .with("not-found", () => errors.NOT_FOUND({ cause: error, }))
    .with("unknown", () => error)
    .exhaustive();
}

/**
 * The operation error for a failed preview: a typed error stays as it is, a known checkout
 * failure maps to its typed error, and an unknown error is logged once and answers CONFLICT.
 */
export function previewOperationError(
  errors: CheckoutOperationErrors,
  error: unknown,
  startedAt: number,
): unknown {
  if (isCMSOperationError(error)) return error;
  if (classifyCheckoutError(error) !== "unknown") return checkoutOperationError(errors, error);

  writeCmsError(
    {
      component: "operation",
      durationMs: Math.max(0, Date.now() - startedAt),
      event: "checkout.preview.failed",
      operation: "checkout.preview",
    },
    error,
    "Checkout preview failed with an unexpected error",
  );

  return errors.CONFLICT({ cause: error, });
}
