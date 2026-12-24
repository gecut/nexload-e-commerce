import type { orderStatuses } from "@repo/schema/orders/order";

import { match } from "ts-pattern";

const CLOSES_ORDER = "سفارش بسته می‌شود و کالاها دوباره قابل فروش می‌شوند.";

/** What the question before a cancel says will happen. */
export function cancelConsequence(status: (typeof orderStatuses)[number]): string {
  return match(status)
    .with("pending-payment", () => CLOSES_ORDER)
    .with(
      "paid",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "expired",
      () => `${CLOSES_ORDER} یک «بازگشت وجه» هم باز می‌شود تا پول مشتری را برگردانید.`,
    )
    .exhaustive();
}
