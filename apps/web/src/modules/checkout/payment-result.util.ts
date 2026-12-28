import {
  type PaymentRejectionReason,
  paymentRejectionReasonSchema,
  type PaymentResultOutcome,
  paymentResultOutcomeSchema,
} from "@repo/contracts/cms";
import { customOrderPaymentPurposeSchema } from "@repo/contracts/custom-orders";
import { match, P } from "ts-pattern";
import { z } from "zod";

import { parseOrderId } from "@/shared/lib";

type QueryValue = string | string[] | undefined;

const idSchema = z.string().regex(/^\d{1,12}$/).nullable().catch(null);

export const paymentResultTargetSchema = z.discriminatedUnion("target", [
  z.object({
    orderId: idSchema,
    target: z.literal("order"),
  }),
  z.object({
    customOrderId: idSchema,
    // A missing or malformed purpose keeps the custom-order target: the copy names no purpose, the link still works.
    purpose: customOrderPaymentPurposeSchema.nullable().catch(null),
    target: z.literal("custom-order"),
  }),
]);

export type PaymentResultTarget = z.infer<typeof paymentResultTargetSchema>;

/** The parsed `/payment/result` redirect query; the API's `PaymentResult` is a different type. */
export type PaymentResultQuery = {
  outcome: PaymentResultOutcome;
  reason: null | PaymentRejectionReason;
  target: PaymentResultTarget;
};

export type PaymentResultCopy = {
  description: string;
  title: string;
  tone: "danger" | "success" | "warning";
};

const refundNotice = "مبلغ به‌صورت خودکار به حساب شما برمی‌گردد.";

const outcomeSchema = paymentResultOutcomeSchema.catch("error");

function first(value: QueryValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** The redirect query is untrusted input: anything unknown becomes `error` or `null`. */
export function readPaymentResult(query: Record<string, QueryValue>): PaymentResultQuery {
  const outcome = outcomeSchema.parse(first(query.outcome));
  const parsedReason = paymentRejectionReasonSchema.safeParse(first(query.reason));
  const reason = outcome === "rejected" && parsedReason.success ? parsedReason.data : null;
  const parsedTarget = paymentResultTargetSchema.safeParse({
    customOrderId: first(query.customOrderId) ?? null,
    orderId: first(query.orderId) ?? null,
    purpose: first(query.purpose),
    target: first(query.target) ?? "order",
  });
  const target: PaymentResultTarget = parsedTarget.success
    ? parsedTarget.data
    : { orderId: null, target: "order" };

  return { outcome, reason, target };
}

/**
 * The shop order that may count as a purchase, or null. The payment of a custom order is not one, and an order that was
 * already paid counts on the page of its own payment. The address is untrusted: the server still has to say it is paid.
 */
export function purchasedOrderId({ outcome, target }: PaymentResultQuery): null | number {
  if (target.target !== "order" || target.orderId === null) return null;

  return outcome === "succeeded" || outcome === "pending" ? parseOrderId(target.orderId) : null;
}

function rejectionSentence(reason: null | PaymentRejectionReason): string {
  return match(reason)
    .with("order-expired", () => "مهلت پرداخت این سفارش تمام شده بود.")
    .with("order-cancelled", () => "این سفارش لغو شده بود.")
    .with("order-already-paid", () => "این سفارش قبلاً پرداخت شده است.")
    .with("amount-mismatch", () => "مبلغ پرداخت با مبلغ سفارش یکسان نبود.")
    .with("session-expired", null, () => "نشست پرداخت منقضی شده بود.")
    .exhaustive();
}

export function paymentResultCopy(
  result: PaymentResultQuery,
  customOrderNumber: string | null = null,
): PaymentResultCopy {
  const orderRef = customOrderNumber ? ` ${customOrderNumber}` : "";

  return match<PaymentResultOutcome, PaymentResultCopy>(result.outcome)
    .with("succeeded", () => ({
      description: match(result.target)
        .with(
          P.union({ target: "order" }, { purpose: null, target: "custom-order" }),
          () => "سفارش شما ثبت شده و وضعیت پرداخت آن در حساب کاربری به‌روزرسانی شد.",
        )
        .with(
          { purpose: "deposit", target: "custom-order" },
          () => `بیعانهٔ سفارش${orderRef} پرداخت شد؛ تولید پس از بررسی طرح آغاز می‌شود.`,
        )
        .with(
          { purpose: "balance", target: "custom-order" },
          () => `باقی‌ماندهٔ سفارش${orderRef} پرداخت شد؛ سفارش برای ارسال آماده می‌شود.`,
        )
        .exhaustive(),
      title: "پرداخت با موفقیت تأیید شد",
      tone: "success",
    }))
    .with("cancelled", () => ({
      description: match(result.target)
        .with({ target: "order" }, () => "پرداخت لغو شد یا در درگاه کامل نشد. از صفحه سفارش می‌توانید دوباره تلاش کنید.")
        .with({ target: "custom-order" }, () => "پرداخت انجام نشد؛ می‌توانید از صفحهٔ سفارش دوباره پرداخت کنید.")
        .exhaustive(),
      title: "پرداخت انجام نشد",
      tone: "danger",
    }))
    .with("failed", () => ({
      description: match(result.target)
        .with({ target: "order" }, () => "درگاه پرداخت این تراکنش را تأیید نکرد. از صفحه سفارش می‌توانید دوباره تلاش کنید.")
        .with({ target: "custom-order" }, () => "پرداخت انجام نشد؛ می‌توانید از صفحهٔ سفارش دوباره پرداخت کنید.")
        .exhaustive(),
      title: "پرداخت تأیید نشد",
      tone: "danger",
    }))
    .with("pending", () => ({
      description: "نتیجه تا چند دقیقه دیگر در صفحه سفارش دیده می‌شود. لطفاً دوباره پرداخت نکنید.",
      title: "پرداخت در حال بررسی است",
      tone: "warning",
    }))
    .with("rejected", () => ({
      description: `${rejectionSentence(result.reason)} ${refundNotice}`,
      title: "پرداخت ثبت نشد",
      tone: "danger",
    }))
    .with("error", () => ({
      description: `اگر مبلغی از حساب شما کم شده و سفارش پرداخت‌شده نیست، ${refundNotice}`,
      title: "نتیجه پرداخت مشخص نشد",
      tone: "warning",
    }))
    .exhaustive();
}
