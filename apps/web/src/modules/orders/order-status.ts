import { match } from "ts-pattern";

export const orderStatusLabels = {
  "pending-payment": "در انتظار پرداخت",
  paid: "پرداخت‌شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
  expired: "منقضی‌شده",
} as const;

export type OrderStatus = keyof typeof orderStatusLabels;

export type OrderStatusTone = "danger" | "neutral" | "success" | "warning";

export function orderStatusTone(status: OrderStatus): OrderStatusTone {
  return match(status)
    .with("paid", "delivered", () => "success" as const)
    .with("cancelled", "expired", () => "danger" as const)
    .with("pending-payment", () => "warning" as const)
    .with("processing", "shipped", () => "neutral" as const)
    .exhaustive();
}
