import type { PayloadRequest } from "payload";

import type { InvoiceTarget } from "@/shared/lib";

import { paymentEventHandlers } from "@/modules/payments";
import { ensureTargetInvoice } from "@/shared/lib";

import { SEED_CONTEXT } from "../seed-helpers";
import { demoUuid } from "./demo-uuid";

const METHOD_TYPE = "zibal";

/**
 * A successful gateway payment. The demo has no payment method and calls no gateway, so the four rows that the payment
 * package writes (attempt, verification, invoice, event) are written here as it writes them; the shop then books the
 * money with its own handler, in the same transaction.
 */
export async function payTarget(req: PayloadRequest, target: InvoiceTarget): Promise<void> {
  const { amount, invoiceId } = await ensureTargetInvoice(req, target);
  const paidAt = new Date().toISOString();
  const money = { amount, unit: "IRT" as const, };
  const invoice = Number(invoiceId);
  // The number of the invoice makes the provider's numbers of the demo unique.
  const authority = String(4_100_000_000 + invoice);
  const idempotencyKey = demoUuid(`payment-${invoice}`);
  const write = { context: SEED_CONTEXT, overrideAccess: true, req, } as const;
  const attempt = await req.payload.create({
    ...write,
    collection: "payment-attempts",
    data: {
      adjustmentAmount: { amount: 0, unit: "IRT", },
      authority,
      baseAmount: money,
      expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      idempotencyKey,
      idempotencyScope: `${invoice}:${idempotencyKey}`,
      invoice,
      methodSnapshot: { adjustmentPercent: 0, mode: "live", title: "درگاه زیبال", type: METHOD_TYPE, },
      payableAmount: money,
      status: "paid",
    },
  });

  await req.payload.create({
    ...write,
    collection: "payment-verifications",
    data: {
      attempt: attempt.id,
      authority,
      outcome: "succeeded",
      provider: METHOD_TYPE,
      receivedAt: paidAt,
      refNumber: String(710_000_000 + invoice),
      successKey: `${METHOD_TYPE}:${authority}`,
      verifiedAmount: money,
    },
  });
  await req.payload.update({
    ...write,
    collection: "payment-invoices",
    data: { delivery: { status: "not-required", }, paidAmount: money, paidAt, paidAttempt: attempt.id, status: "paid", },
    id: invoice,
  });
  const payload = { amount: money, attemptId: String(attempt.id), methodType: METHOD_TYPE, };

  await req.payload.create({
    ...write,
    collection: "payment-events",
    data: { dispatchedAt: paidAt, invoice, name: "onInvoicePaid", payload, tries: 0, },
  });
  await paymentEventHandlers.onInvoicePaid({ invoiceId, name: "onInvoicePaid", payload, }, req);
}
