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

export function orderStatusClass(status: OrderStatus): string {
  if (status === "delivered" || status === "paid") return "bg-success/10 text-success-soft-foreground";
  if (status === "cancelled" || status === "expired") return "bg-danger/8 text-danger-soft-foreground";
  if (status === "pending-payment") return "bg-warning/10 text-warning-soft-foreground";

  return "bg-surface/8 text-surface";
}
