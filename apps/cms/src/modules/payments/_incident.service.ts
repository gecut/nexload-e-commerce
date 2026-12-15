import type { PaymentRejectionReason } from "@repo/schema/payments/payment-rejection-reason";
import type { PaymentSettlementKind } from "@repo/schema/payments/settlement";
import type { PayloadRequest } from "payload";

import { match } from "ts-pattern";

import { logRefundMilestone, openIncidentRefund, paymentStatusAfterRefund } from "@/modules/refunds";
import { type InvoiceTarget, writeCmsError } from "@/shared/lib";
import { runAfterCommit } from "@nexload-sdk/payload-hooks";

import { lateRejection } from "./_invoice-target.service";
import { addCapture, type CapturedToman, capturedToman, moneySchema, type SettlementContext } from "./_settlement.service";

/**
 * A payment outbox row of an order (`payment.verified`, `payment.rejected`). System write: event handlers run on a
 * request with no user.
 */
export async function writePaymentOutbox(
  req: PayloadRequest,
  paymentId: number,
  event:
    | { payload: { orderId: number; paymentId: number; succeeded: boolean }; type: "payment.verified" }
    | { payload: { orderId: number; reason: PaymentRejectionReason }; type: "payment.rejected" },
): Promise<void> {
  await req.payload.create({
    collection: "outbox-events",
    data: {
      aggregate: "payment",
      aggregateId: String(paymentId),
      nextAttemptAt: new Date().toISOString(),
      payload: event.payload,
      status: "pending",
      type: event.type,
    },
    overrideAccess: true,
    req,
  });
}

function targetLogFields(target: InvoiceTarget) {
  return match(target)
    .with({ targetType: "order", }, ({ orderId, }) => ({ orderId, targetType: target.targetType, }))
    .with({ targetType: "custom-order", }, ({ customOrderId, purpose, }) => ({
      customOrderId,
      purpose,
      targetType: target.targetType,
    }))
    .exhaustive();
}

/**
 * Books a capture the target cannot take: paid late (target closed, already paid, invoice ended) or with a wrong
 * amount. The amount is added to `paidAmount` either way. An order gets a `verification-incident` refund of the
 * captured amount and, for a late payment, `payment.rejected` so the customer hears why; a custom order keeps
 * today's rule: the capture is recorded and refunded outside the site. Logs the incident after commit.
 */
export async function bookIncident(
  req: PayloadRequest,
  context: SettlementContext,
  incident: { amount: number; attemptId: string; kind: Exclude<PaymentSettlementKind, "paid"> },
): Promise<void> {
  const { paymentId, target, } = context;
  const openedRefund = await match(target)
    .with({ targetType: "order", }, async ({ orderId, }) => {
      if (incident.amount <= 0) return null;
      await addCapture(req, paymentId, incident.amount, paymentStatusAfterRefund);
      const { refundId, } = await openIncidentRefund(req, { amount: incident.amount, orderId, paymentId, });

      return { orderId, paymentId, refundId, };
    })
    .with({ targetType: "custom-order", }, async () => {
      if (incident.amount > 0) await addCapture(req, paymentId, incident.amount, () => "paid");

      return null;
    })
    .exhaustive();

  if (incident.kind === "late" && target.targetType === "order") {
    await writePaymentOutbox(req, paymentId, {
      payload: { orderId: target.orderId, reason: await lateRejection(req, target), },
      type: "payment.rejected",
    });
  }
  runAfterCommit(req, `payment-incident:${incident.attemptId}`, () => {
    writeCmsError(
      {
        attemptId: incident.attemptId,
        durationMs: 0,
        event: "payment.verification.incident",
        invoiceId: context.invoiceId,
        paymentId,
        settlementKind: incident.kind,
        ...targetLogFields(target),
      },
      new Error("PAYMENT_VERIFICATION_INCIDENT"),
      "Payment captured for a target that cannot take it",
    );
    if (openedRefund) logRefundMilestone("opened", openedRefund);
  });
}

/** The verified amount of a mismatched attempt, from its newest failed SDK verification row (SDK gap G-P4). */
export async function mismatchedAmount(req: PayloadRequest, attemptId: string): Promise<CapturedToman | null> {
  const verifications = await req.payload.find({
    collection: "payment-verifications",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    sort: "-createdAt",
    where: {
      and: [
        { attempt: { equals: Number(attemptId), }, },
        { outcome: { equals: "failed", }, },
        { "verifiedAmount.amount": { exists: true, }, },
      ],
    },
  });
  const parsed = moneySchema.safeParse(verifications.docs[0]?.verifiedAmount);

  return parsed.success ? capturedToman(parsed.data) : null;
}
