import type { orderEventTypes } from "./event.entity";
import type { orderStatuses } from "./order.entity";

/** The word staff read for each order status: in the form, the lists and the order panel. */
export const orderStatusLabels = {
  "pending-payment": "در انتظار پرداخت",
  paid: "پرداخت‌شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
  expired: "منقضی‌شده",
} as const satisfies Record<(typeof orderStatuses)[number], string>;

/** The word staff read for each event in the history of an order. */
export const orderEventLabels = {
  placed: "ثبت سفارش",
  "payment-attempted": "تلاش برای پرداخت",
  "payment-rejected": "پرداخت ناموفق",
  paid: "پرداخت سفارش",
  processing: "شروع آماده‌سازی",
  shipped: "ارسال سفارش",
  delivered: "تحویل سفارش",
  cancelled: "لغو سفارش",
  expired: "پایان مهلت پرداخت",
  refunded: "بازگشت وجه",
} as const satisfies Record<(typeof orderEventTypes)[number], string>;
