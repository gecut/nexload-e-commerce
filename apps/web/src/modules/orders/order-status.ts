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
  if (status === "delivered" || status === "paid") return "bg-success/10 text-success";
  if (status === "cancelled" || status === "expired") return "bg-danger/8 text-danger";
  if (status === "pending-payment") return "bg-[#f5a524]/12 text-[#9a6200]";
  return "bg-surface/8 text-surface";
}
