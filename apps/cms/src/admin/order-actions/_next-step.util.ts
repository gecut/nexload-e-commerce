import type { orderStatuses } from "@repo/schema/orders/order";

import { match } from "ts-pattern";

import type { NextStep } from "@/shared/ui/next-step.types";

import { nextStepTexts } from "@/shared/ui/next-step.constants";

type OrderStatus = (typeof orderStatuses)[number];

export type OrderMainAction = "delivered" | "processing" | "shipped";

/** The next step of a normal order: what the page says and which button it offers first. */
export function orderNextStep(input: {
  hasOpenRefund: boolean;
  isAdmin: boolean;
  status: OrderStatus;
  trackingRequired: boolean;
}): NextStep<OrderMainAction> {
  const cancelByAdmin = input.isAdmin ? undefined : nextStepTexts.cancelByAdmin;

  return match(input.status)
    .returnType<NextStep<OrderMainAction>>()
    .with("pending-payment", () => ({
      mainAction: null,
      sentence: "منتظر پرداخت مشتری است. فعلاً کاری لازم نیست.",
    }))
    .with("paid", () => ({
      followUp: cancelByAdmin,
      mainAction: "processing",
      sentence: "مبلغ پرداخت شده است. آماده‌سازی را شروع کنید.",
    }))
    .with("processing", () => ({
      followUp: cancelByAdmin,
      mainAction: "shipped",
      sentence: input.trackingRequired ? nextStepTexts.shipWithCode : nextStepTexts.ship,
    }))
    .with("shipped", () => ({ mainAction: "delivered", sentence: nextStepTexts.shipped }))
    .with("delivered", () => ({ mainAction: null, sentence: nextStepTexts.delivered }))
    .with("cancelled", () => ({
      mainAction: null,
      // Only an admin sees the refund card that the longer sentence points to.
      sentence: input.isAdmin && input.hasOpenRefund
        ? `${nextStepTexts.cancelled} واریز پول مشتری را در کارت «بازگشت وجه»، پایین همین صفحه، ثبت کنید.`
        : nextStepTexts.cancelled,
    }))
    .with("expired", () => ({ mainAction: null, sentence: nextStepTexts.expired }))
    .exhaustive();
}
