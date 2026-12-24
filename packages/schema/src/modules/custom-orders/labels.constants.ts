import type { CustomOrderStatus } from "./custom-order.entity";
import type { CustomOrderEventType } from "./event.entity";

/** The word staff read for each custom order status; the events reuse it for their status before and after. */
export const customOrderStatusLabels = {
  "awaiting-deposit": "در انتظار پرداخت بیعانه",
  "deposit-paid": "بیعانه پرداخت‌شده",
  "design-review": "در حال بررسی طرح",
  "in-production": "در حال تولید",
  "awaiting-balance": "در انتظار پرداخت باقی‌مانده",
  "ready-to-ship": "آماده ارسال",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
  expired: "منقضی‌شده",
} as const satisfies Record<CustomOrderStatus, string>;

/** The word staff read for each event in the history of a custom order. */
export const customOrderEventLabels = {
  placed: "ثبت سفارش",
  "deposit-attempted": "تلاش برای پرداخت بیعانه",
  "deposit-rejected": "پرداخت ناموفق بیعانه",
  "deposit-paid": "پرداخت بیعانه",
  "design-review": "شروع بررسی طرح",
  "in-production": "شروع تولید",
  "awaiting-balance": "پایان تولید",
  "balance-attempted": "تلاش برای پرداخت باقی‌مانده",
  "balance-rejected": "پرداخت ناموفق باقی‌مانده",
  "ready-to-ship": "آماده ارسال شد",
  shipped: "ارسال سفارش",
  delivered: "تحویل سفارش",
  cancelled: "لغو سفارش",
  expired: "پایان مهلت پرداخت",
  "file-replaced": "تعویض فایل طرح",
  "adjustment-added": "تغییر مبلغ",
  refunded: "بازگشت وجه",
} as const satisfies Record<CustomOrderEventType, string>;
