import type { refundCauses, refundStatuses } from "./refund.entity";

/** The word staff read for each refund status. */
export const refundStatusLabels = {
  pending: "در انتظار واریز",
  paid: "واریزشده",
  rejected: "ردشده",
} as const satisfies Record<(typeof refundStatuses)[number], string>;

/** The word staff read for why money goes back to the customer. */
export const refundCauseLabels = {
  "order-cancelled": "لغو سفارش",
  return: "بازگرداندن کالا",
  "verification-incident": "مشکل در پرداخت",
  other: "سایر",
} as const satisfies Record<(typeof refundCauses)[number], string>;
