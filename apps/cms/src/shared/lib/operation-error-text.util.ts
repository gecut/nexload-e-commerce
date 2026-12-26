import { match } from "ts-pattern";

import { isCMSOperationError } from "@nexload-sdk/payload-operations/errors";

/**
 * The sentence for a failed operation of an order panel. A deed may bring its own sentence for `CONFLICT`, and one for
 * a failure that has no name here.
 */
export function operationErrorText(error: unknown, conflict?: string, unnamed?: string): string {
  const code = isCMSOperationError(error) ? error.code : null;

  return match(code)
    .with("CONFLICT", () => conflict ?? "انجام نشد؛ وضعیت این سفارش عوض شده است. دوباره نگاه کنید.")
    // The client refuses a wrong input by itself, before it sends anything, and with a code of its own.
    .with("BAD_REQUEST", "INPUT_VALIDATION_FAILED", () => "بخشی از اطلاعات خالی یا نادرست است. دوباره بررسی کنید.")
    .with("FORBIDDEN", () => "شما اجازه این کار را ندارید. از مدیر بخواهید انجام دهد.")
    .with("NOT_FOUND", () => "این مورد پیدا نشد؛ شاید حذف شده باشد.")
    .with("RATE_LIMITED", () => "کمی صبر کنید و دوباره تلاش کنید.")
    .with("UNAUTHORIZED", () => "از پنل خارج شده‌اید. دوباره وارد شوید.")
    // Open input: the framework has more codes (a timeout, a server error), and a lost connection has none.
    .otherwise(() => unnamed ?? "انجام نشد. دوباره تلاش کنید؛ اگر باز هم نشد، به مسئول فنی سایت خبر دهید.");
}
