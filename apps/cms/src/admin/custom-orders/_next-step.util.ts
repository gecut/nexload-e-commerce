import type { CustomOrderStatus } from "@repo/schema/custom-orders/custom-order";

import { match } from "ts-pattern";

import type { NextStep } from "@/shared/ui/next-step.types";

import { formatToman } from "@/shared/lib/staff-format.util";
import { nextStepTexts } from "@/shared/ui/next-step.constants";

export type CustomOrderMainAction =
  | "awaiting-balance"
  | "delivered"
  | "design-review"
  | "in-production"
  | "shipped";

/** What follows the end of the production: the customer pays the rest, or the order can be shipped at once. */
function afterProduction(balanceDue: number): string {
  return balanceDue > 0
    ? `بعد از آن، مشتری باید ${formatToman(balanceDue)} پرداخت کند.`
    : "بعد از آن، سفارش آماده ارسال می‌شود.";
}

/** The next step of a custom order: what the page says and which button it offers first. */
export function customOrderNextStep(input: {
  balanceDue: number;
  isAdmin: boolean;
  status: CustomOrderStatus;
  trackingRequired: boolean;
}): NextStep<CustomOrderMainAction> {
  const cancelByAdmin = input.isAdmin ? undefined : nextStepTexts.cancelByAdmin;
  const changesByAdmin = input.isAdmin ? undefined : "لغو و تغییر مبلغ این سفارش فقط با مدیر است.";

  return match(input.status)
    .returnType<NextStep<CustomOrderMainAction>>()
    .with("awaiting-deposit", () => ({
      followUp: cancelByAdmin,
      mainAction: null,
      sentence: "منتظر پرداخت بیعانه است. فعلاً کاری لازم نیست.",
    }))
    .with("deposit-paid", () => ({
      followUp: changesByAdmin,
      mainAction: "design-review",
      sentence: "بیعانه پرداخت شده است. بررسی طرح را شروع کنید.",
    }))
    .with("design-review", () => ({
      followUp: changesByAdmin,
      mainAction: "in-production",
      sentence: "فایل‌ها و جدول سایز را ببینید. اگر طرح درست است، تولید را شروع کنید.",
    }))
    .with("in-production", () => ({
      followUp: changesByAdmin,
      mainAction: "awaiting-balance",
      sentence: `وقتی تولید تمام شد، آن را ثبت کنید. ${afterProduction(input.balanceDue)}`,
    }))
    .with("awaiting-balance", () => ({
      followUp: cancelByAdmin,
      mainAction: null,
      sentence: `منتظر پرداخت ${formatToman(input.balanceDue)} باقی‌مانده است. بعد از پرداخت، سفارش خودش آماده ارسال می‌شود.`,
    }))
    .with("ready-to-ship", () => ({
      followUp: cancelByAdmin,
      mainAction: "shipped",
      sentence: input.trackingRequired ? nextStepTexts.shipWithCode : nextStepTexts.ship,
    }))
    .with("shipped", () => ({ mainAction: "delivered", sentence: nextStepTexts.shipped }))
    .with("delivered", () => ({ mainAction: null, sentence: nextStepTexts.delivered }))
    .with("cancelled", () => ({ mainAction: null, sentence: nextStepTexts.cancelled }))
    .with("expired", () => ({ mainAction: null, sentence: nextStepTexts.expired }))
    .exhaustive();
}
