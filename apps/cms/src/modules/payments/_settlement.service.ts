import type { PaymentSettlementKind } from "@repo/schema/payments/settlement";
import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { match } from "ts-pattern";
import { z } from "zod";

import { lockPayment } from "@/modules/refunds";
import {
  type InvoiceTarget,
  lockCustomOrderForUpdate,
  lockOrderForUpdate,
  paymentWhere,
  postgresTransaction,
} from "@/shared/lib";
import { convertMoney, type Money } from "@nexload-sdk/persian";

import { targetOfRef } from "./_invoice-target.service";

/** A stored SDK amount: a safe integer in Rial or Toman. */
export const moneySchema = z.object({ amount: z.number().int().safe(), unit: z.enum(["IRR", "IRT"]), });

/** The invoice's shop target and the target's `payments` row, the ledger the captured money is booked into. */
export type SettlementContext = { invoiceId: string; paymentId: number; target: InvoiceTarget };

/** A captured amount in Toman. `exact: false` when the provider's Rial amount is not a whole Toman: a mismatch. */
export type CapturedToman = { amount: number; exact: boolean };

/**
 * Converts a verified amount to Toman. A Rial amount that is not a whole Toman cannot equal a Toman invoice, so it is
 * a mismatch; it is booked rounded up, so the incident refund never returns less than the customer paid.
 */
export function capturedToman(value: Money): CapturedToman {
  const roundedUp = convertMoney(value, "IRT", { rounding: "ceil", }).amount;
  const roundedDown = convertMoney(value, "IRT", { rounding: "floor", }).amount;

  return { amount: roundedUp, exact: roundedUp === roundedDown, };
}

/**
 * Reads the invoice's target and its payment. The invoice ref names the target, not `payments.invoice`: a replaced
 * balance invoice is no longer linked, yet a late payment on it still belongs to that target. Throws on an invoice
 * the shop did not write or a target with no payment row; the event stays undispatched and visible to the admin.
 */
export async function settlementContext(req: PayloadRequest, invoiceId: string): Promise<SettlementContext> {
  const invoice = await req.payload.findByID({
    collection: "payment-invoices",
    depth: 0,
    id: Number(invoiceId),
    overrideAccess: true,
    req,
  });
  const target = targetOfRef(invoice.ref);

  if (!target) throw new Error("PAYMENT_EVENT_TARGET_UNKNOWN");
  const payments = await req.payload.find({
    collection: "payments",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: paymentWhere(target),
  });
  const payment = payments.docs[0];

  if (!payment) throw new Error("PAYMENT_EVENT_PAYMENT_MISSING");

  return { invoiceId, paymentId: payment.id, target, };
}

/** Locks the target row first, so the lock order is target -> payment -> refund everywhere. */
export async function lockTarget(req: PayloadRequest, target: InvoiceTarget): Promise<void> {
  const locked = await match(target)
    .with({ targetType: "order", }, ({ orderId, }) => lockOrderForUpdate(req, orderId))
    .with({ targetType: "custom-order", }, ({ customOrderId, }) => lockCustomOrderForUpdate(req, customOrderId))
    .exhaustive();

  if (!locked) throw new Error("PAYMENT_EVENT_TARGET_MISSING");
}

/**
 * Adds a capture to the payment under its row lock. Captured money is cumulative: a second capture never overwrites
 * the first, and `paidAt` keeps the first capture's time.
 */
export async function addCapture(
  req: PayloadRequest,
  paymentId: number,
  amount: number,
  statusOf: (paidAmount: number, refundedAmount: number) => "paid" | "partially-refunded" | "refunded",
): Promise<void> {
  const payment = await lockPayment(req, paymentId);

  if (!payment) throw new Error("PAYMENT_EVENT_PAYMENT_MISSING");
  const paidAmount = payment.paidAmount + amount;

  await req.payload.update({
    collection: "payments",
    data: {
      paidAmount,
      paidAt: payment.paidAt ?? new Date().toISOString(),
      status: statusOf(paidAmount, payment.refundedAmount),
    },
    id: paymentId,
    overrideAccess: true,
    req,
  });
}

/**
 * Books one SDK attempt into the settlement ledger, on the caller's transaction. The unique `attempt` makes a
 * replayed payment event a no-op: `duplicate` means an earlier delivery already booked this attempt and the caller
 * returns without changes. `ON CONFLICT DO NOTHING` keeps the transaction usable on a duplicate; a concurrent
 * delivery of the same attempt waits on the unique index until the first one commits or rolls back.
 */
export async function recordSettlement(
  req: PayloadRequest,
  input: { amount: number; attemptId: string; invoiceId: string; kind: PaymentSettlementKind; paymentId: number },
): Promise<"recorded" | "duplicate"> {
  const inserted = await postgresTransaction(req).execute<{ id: number }>(sql`
    INSERT INTO payment_settlements (attempt, invoice_id, payment_id, kind, amount)
    VALUES (${input.attemptId}, ${Number(input.invoiceId)}, ${input.paymentId}, ${input.kind}, ${input.amount})
    ON CONFLICT (attempt) DO NOTHING
    RETURNING id
  `);

  return inserted.rows.length > 0 ? "recorded" : "duplicate";
}

/** Changes how a settlement booked in this transaction ended: an on-time capture its target refused is `late`. */
export async function rebookSettlement(req: PayloadRequest, attemptId: string, kind: PaymentSettlementKind): Promise<void> {
  await postgresTransaction(req).execute(sql`
    UPDATE payment_settlements
    SET kind = ${kind}, updated_at = now()
    WHERE attempt = ${attemptId}
  `);
}
