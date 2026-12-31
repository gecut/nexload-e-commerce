import {
  type PaymentRejectionReason,
  paymentRejectionReasonSchema,
  type PaymentResultOutcome,
  paymentResultOutcomeSchema,
} from "@repo/contracts/cms";
import { match } from "ts-pattern";
import * as z from "zod";

import { parseOrderId } from "@/shared/lib";

type QueryValue = string | string[] | undefined;

const idSchema = z.string().regex(/^\d{1,12}$/).nullable().catch(null);

/** The parsed `/payment/result` redirect query; the API's `PaymentResult` is a different type. */
export type PaymentResultQuery = {
  orderId: null | string;
  outcome: PaymentResultOutcome;
  reason: null | PaymentRejectionReason;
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

  return { orderId: idSchema.parse(first(query.orderId) ?? null), outcome, reason };
}

/**
 * The order that may count as a purchase, or null. An order that was already paid counts on the page of its own
 * payment. The address is untrusted: the server still has to say it is paid.
 */
export function purchasedOrderId({ orderId, outcome }: PaymentResultQuery): null | number {
  if (orderId === null) return null;

  return outcome === "succeeded" || outcome === "pending" ? parseOrderId(orderId) : null;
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

export function paymentResultCopy(result: PaymentResultQuery): PaymentResultCopy {
  return match<PaymentResultOutcome, PaymentResultCopy>(result.outcome)
    .with("succeeded", () => ({
      description: "سفارش شما ثبت شده و وضعیت پرداخت آن در حساب کاربری به‌روزرسانی شد.",
      title: "پرداخت با موفقیت تأیید شد",
      tone: "success",
    }))
    .with("cancelled", () => ({
      description: "پرداخت لغو شد یا در درگاه کامل نشد. از صفحه سفارش می‌توانید دوباره تلاش کنید.",
      title: "پرداخت انجام نشد",
      tone: "danger",
    }))
    .with("failed", () => ({
      description: "درگاه پرداخت این تراکنش را تأیید نکرد. از صفحه سفارش می‌توانید دوباره تلاش کنید.",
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
