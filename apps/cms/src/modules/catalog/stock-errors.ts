import { match } from "ts-pattern";

/** Codes of the errors that the stock module throws. The error message is the code. */
export const STOCK_ERROR_CODES = ["INSUFFICIENT_STOCK", "STOCK_ALREADY_RELEASED"] as const;

export type StockErrorCode = (typeof STOCK_ERROR_CODES)[number];

export class StockError extends Error {
  readonly code: StockErrorCode;

  constructor(code: StockErrorCode) {
    super(code);
    this.name = "StockError";
    this.code = code;
  }
}

/** What a stock error means for the caller; null when the error is not a stock error. */
export function classifyStockError(error: unknown): "conflict" | null {
  if (!(error instanceof StockError)) return null;

  return match(error.code)
    .with("INSUFFICIENT_STOCK", "STOCK_ALREADY_RELEASED", () => "conflict" as const)
    .exhaustive();
}

/** The defined-error factories that a stock error maps to. */
export type StockOperationErrors = {
  CONFLICT: (options?: { cause?: unknown }) => unknown
};

/** The operation error for a stock error; any other error is returned unchanged to be re-thrown. */
export function stockOperationError(errors: StockOperationErrors, error: unknown): unknown {
  return match(classifyStockError(error))
    .with("conflict", () => errors.CONFLICT({ cause: error, }))
    .with(null, () => error)
    .exhaustive();
}
