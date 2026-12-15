import type { PaymentRejectionReason } from "@repo/schema/payments/payment-attempt";
import type { PayloadRequest } from "payload";

import { customOrderStatuses } from "@repo/schema/custom-orders/custom-order";
import { orderStatuses } from "@repo/schema/orders/order";
import { match, P } from "ts-pattern";
import { z } from "zod";

import { type InvoiceTarget, relationId } from "@/shared/lib";

import type { PaymentHandlers } from "./payment.types";

import { PAYMENT_SETTLEMENTS_SLUG } from "./settlement.collection";

/** An invoice `ref` the shop wrote (`invoiceRefOf`), read back into its target; anything else names no shop target. */
const invoiceRefSchema = z.object({
  refId: z.string().regex(/^\d{1,12}$/u)
    .transform(Number),
  type: z.enum(["order", "custom-order-deposit", "custom-order-balance"]),
});

function targetOfRef(ref: unknown): InvoiceTarget | null {
  const parsed = invoiceRefSchema.safeParse(ref);

  if (!parsed.success) return null;
  const { refId, type, } = parsed.data;

  return match(type)
    .with("order", (): InvoiceTarget => ({ orderId: refId, purpose: "full", targetType: "order", }))
    .with("custom-order-deposit", (): InvoiceTarget => ({ customOrderId: refId, purpose: "deposit", targetType: "custom-order", }))
    .with("custom-order-balance", (): InvoiceTarget => ({ customOrderId: refId, purpose: "balance", targetType: "custom-order", }))
    .exhaustive();
}

/**
 * Why a payment captured after its invoice ended was not accepted, from the target's status now: it closed
 * (expired, cancelled), it was already paid, or it still waits for this payment through a newer invoice.
 */
async function lateRejection(req: PayloadRequest, target: InvoiceTarget): Promise<PaymentRejectionReason> {
  return match(target)
    .with({ targetType: "order", }, async ({ orderId, }) => {
      const order = await req.payload.findByID({ collection: "orders", depth: 0, id: orderId, overrideAccess: true, req, });

      return match(z.enum(orderStatuses).parse(order.status))
        .with("expired", () => "order-expired" as const)
        .with("cancelled", () => "order-cancelled" as const)
        .with("pending-payment", () => "session-expired" as const)
        .with(P.union("paid", "processing", "shipped", "delivered"), () => "order-already-paid" as const)
        .exhaustive();
    })
    .with({ targetType: "custom-order", }, async ({ customOrderId, purpose, }) => {
      const customOrder = await req.payload.findByID({
        collection: "custom-orders",
        depth: 0,
        id: customOrderId,
        overrideAccess: true,
        req,
      });
      const status = z.enum(customOrderStatuses).parse(customOrder.status);
      const stillDue = (purpose === "deposit" && status === "awaiting-deposit") || (purpose === "balance" && status === "awaiting-balance");

      if (stillDue) return "session-expired" as const;

      return match(status)
        .with("expired", () => "order-expired" as const)
        .with("cancelled", () => "order-cancelled" as const)
        .with(
          P.union("awaiting-deposit", "deposit-paid", "design-review", "in-production", "awaiting-balance", "ready-to-ship", "shipped", "delivered"),
          () => "order-already-paid" as const,
        )
        .exhaustive();
    })
    .exhaustive();
}

/**
 * What the API result page needs about one SDK attempt: the target its invoice pays for, the attempt status, how
 * the shop booked it (`payment-settlements`, null until the event handler ran) and, for a refused booking, why.
 */
export const describeAttemptHandler: PaymentHandlers["describeAttempt"] = async ({ errors, input, req, }) => {
  const attempts = await req.payload.find({
    collection: "payment-attempts",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: { id: { equals: Number(input.attemptId), }, },
  });
  const attempt = attempts.docs[0];

  if (!attempt) throw errors.NOT_FOUND();
  const invoice = await req.payload.findByID({
    collection: "payment-invoices",
    depth: 0,
    id: relationId(attempt.invoice),
    overrideAccess: true,
    req,
  });
  const settlements = await req.payload.find({
    collection: PAYMENT_SETTLEMENTS_SLUG,
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: { attempt: { equals: String(attempt.id), }, },
  });
  const settlement = settlements.docs[0]?.kind ?? null;
  const target = targetOfRef(invoice.ref);
  const rejectionReason = await match(settlement)
    .with(P.union(null, "paid"), () => Promise.resolve(null))
    .with("mismatch", () => Promise.resolve("amount-mismatch" as const))
    .with("late", () => (target ? lateRejection(req, target) : Promise.resolve(null)))
    .exhaustive();

  return { attemptStatus: attempt.status, rejectionReason, settlement, target, };
};
