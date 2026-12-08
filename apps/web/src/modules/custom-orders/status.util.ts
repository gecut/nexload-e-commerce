import type { CustomOrderDetail } from "@repo/contracts/custom-orders";

import { match, P } from "ts-pattern";

export type CustomOrderStatus = CustomOrderDetail["status"];

export type CustomOrderStatusTone = "danger" | "neutral" | "success" | "warning";

export type CustomOrderCustomerAction = "pay-balance" | "pay-deposit";

export const customOrderForwardStatuses = [
  "awaiting-deposit",
  "deposit-paid",
  "design-review",
  "in-production",
  "awaiting-balance",
  "ready-to-ship",
  "shipped",
  "delivered",
] as const satisfies readonly CustomOrderStatus[];

export const customOrderStatusLabels: Record<CustomOrderStatus, string> = {
  "awaiting-balance": "در انتظار پرداخت باقی‌مانده",
  "awaiting-deposit": "در انتظار پرداخت بیعانه",
  cancelled: "لغو شد",
  delivered: "تحویل شد",
  "deposit-paid": "بیعانه پرداخت شد",
  "design-review": "بررسی طرح",
  expired: "منقضی شد",
  "in-production": "در حال تولید",
  "ready-to-ship": "آمادهٔ ارسال",
  shipped: "ارسال شد",
};

export function customOrderStatusTone(status: CustomOrderStatus): CustomOrderStatusTone {
  return match(status)
    .with(
      P.union("deposit-paid", "ready-to-ship", "shipped", "delivered"),
      () => "success" as const,
    )
    .with(P.union("awaiting-deposit", "awaiting-balance"), () => "warning" as const)
    .with(P.union("cancelled", "expired"), () => "danger" as const)
    .with(P.union("design-review", "in-production"), () => "neutral" as const)
    .exhaustive();
}

export function customerCustomOrderAction(
  status: CustomOrderStatus,
): CustomOrderCustomerAction | null {
  return match(status)
    .with("awaiting-deposit", () => "pay-deposit" as const)
    .with("awaiting-balance", () => "pay-balance" as const)
    .with(
      P.union(
        "deposit-paid",
        "design-review",
        "in-production",
        "ready-to-ship",
        "shipped",
        "delivered",
        "cancelled",
        "expired",
      ),
      () => null,
    )
    .exhaustive();
}
