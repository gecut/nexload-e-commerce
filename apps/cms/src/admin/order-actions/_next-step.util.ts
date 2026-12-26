import type { orderStatuses } from "@repo/schema/orders/order";

import { match } from "ts-pattern";

import type { NextStep } from "@/shared/ui/next-step.types";

import { nextStepTexts } from "@/shared/ui/next-step.constants";

type OrderStatus = (typeof orderStatuses)[number];

export type OrderMainAction = "delivered" | "processing" | "shipped";

const REFUND_WAITS = "پول مشتری باید برگردد. واریز آن را در کارت «بازگشت وجه»، پایین همین صفحه، ثبت کنید.";

/** The next step of a normal order: what the page says and which button it offers first. */
export function orderNextStep(input: {
  hasOpenRefund: boolean;
  isAdmin: boolean;
  status: OrderStatus;
  trackingRequired: boolean;
}): NextStep<OrderMainAction> {
  const cancelByAdmin = input.isAdmin ? undefined : nextStepTexts.cancelByAdmin;
  // A payment that came late, twice or with a wrong amount opens one in any status. Only an admin sees its card.
  const hasRefundCard = input.isAdmin && input.hasOpenRefund;

  const step = match(input.status)
    .returnType<NextStep<OrderMainAction>>()
    .with("pending-payment", () => ({
      mainAction: null,
      sentence: hasRefundCard ? "منتظر پرداخت مشتری است." : "منتظر پرداخت مشتری است. فعلاً کاری لازم نیست.",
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
    .with("delivered", () => ({
      mainAction: null,
      sentence: hasRefundCard ? "سفارش به دست مشتری رسیده است." : nextStepTexts.delivered,
    }))
    .with("cancelled", () => ({ mainAction: null, sentence: nextStepTexts.cancelled }))
    .with("expired", () => ({ mainAction: null, sentence: nextStepTexts.expired }))
    .exhaustive();

  return hasRefundCard ? { ...step, sentence: `${step.sentence} ${REFUND_WAITS}` } : step;
}
