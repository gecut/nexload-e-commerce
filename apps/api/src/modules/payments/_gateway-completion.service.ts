import type { PaymentRejectionReason, PaymentResultOutcome, PaymentTarget } from "@repo/contracts/cms";

import { match } from "ts-pattern";

import { cms, logApiError } from "@/shared/lib";

import { rialToToman } from "./_rial.util";
import { verifyZibalPayment } from "./_zibal.adapter";

export type PaymentResult = {
  outcome: Extract<PaymentResultOutcome, "failed" | "pending" | "rejected" | "succeeded">
  reason: PaymentRejectionReason | null
  target: PaymentTarget
};

export type GatewayPaymentDeps = {
  prepare(reference: string): Promise<{
    amount: number | null
    decision: "already-recorded" | "in-progress" | "reject" | "verify"
    outcome: "failed" | "rejected" | "succeeded" | null
    reason: PaymentRejectionReason | null
    target: PaymentTarget
  }>
  record(input: {
    captured: boolean
    providerData: Record<string, unknown>
    reference: string
    verifiedAmountInToman: number
  }): Promise<{ status: "failed" | "succeeded", target: PaymentTarget }>
  verifyAtGateway(reference: string): Promise<{
    amountInRial: number | null
    captured: boolean
    providerData: Record<string, unknown>
  }>
};

// A captured payment is recorded with the amount the gateway charged; an uncaptured one with the attempt amount.
function recordedAmountInToman (
  verification: { amountInRial: number | null, captured: boolean },
  attemptAmountInToman: number | null
): number {
  const amount = verification.captured
    ? verification.amountInRial
    : attemptAmountInToman;

  if (amount === null) throw new Error("PAYMENT_VERIFICATION_AMOUNT_MISSING");

  return verification.captured ? rialToToman(amount) : amount;
}

async function verifyAndRecord (
  deps: GatewayPaymentDeps,
  reference: string,
  target: PaymentTarget,
  amountInToman: number | null
): Promise<PaymentResult> {
  const startedAt = Date.now();

  try {
    const verification = await deps.verifyAtGateway(reference);
    const verifiedAmountInToman = recordedAmountInToman(
      verification, amountInToman
    );
    const recorded = await deps.record({
      captured: verification.captured,
      providerData: verification.providerData,
      reference,
      verifiedAmountInToman,
    });

    return { outcome: recorded.status, reason: null, target: recorded.target, };
  } catch (error) {
    // The one error log for a failed attempt: the gateway call logs nothing itself.
    // The attempt stays `verifying`; the reconciler finishes it once its lease ends.
    logApiError(
      {
        component: "payments",
        durationMs: Math.max(
          0, Date.now() - startedAt
        ),
        event: "payment.verification.record_failed",
        operation: "payments.verify-and-record",
        ...target,
      }, error, "Payment verification could not be recorded"
    );

    return { outcome: "pending", reason: null, target, };
  }
}

/**
 * The query of the API -> web `/payment/result` redirect: the outcome, the target it is about, and the refusal reason.
 * An order reads `target=order&orderId=…`; a custom order reads `target=custom-order&customOrderId=…&purpose=…`.
 */
export function paymentResultQuery (
  outcome: PaymentResultOutcome,
  details: { reason?: string | null, target?: PaymentTarget | null } = {}
): URLSearchParams {
  const query = new URLSearchParams({ outcome, });

  if (details.target) {
    query.set(
      "target", details.target.targetType
    );
    match(details.target)
      .with(
        { targetType: "order", }, ({ orderId, }) => { query.set(
          "orderId", String(orderId)
        ); }
      )
      .with(
        { targetType: "custom-order", }, ({ customOrderId, purpose, }) => {
          query.set(
            "customOrderId", String(customOrderId)
          );
          query.set(
            "purpose", purpose
          );
        }
      )
      .exhaustive();
  }
  if (details.reason) query.set(
    "reason", details.reason
  );

  return query;
}

/**
 * The one sequence that completes a gateway payment: the CMS decides first, the gateway is
 * called only on `verify`, and the CMS records the gateway answer.
 */
export function createGatewayPaymentCompleter (deps: GatewayPaymentDeps): (reference: string) => Promise<PaymentResult> {
  return async (reference) => {
    const prepared = await deps.prepare(reference);

    return match(prepared.decision)
      .with(
        "reject", (): PaymentResult => ({ outcome: "rejected", reason: prepared.reason, target: prepared.target, })
      )
      .with(
        "in-progress", (): PaymentResult => ({ outcome: "pending", reason: null, target: prepared.target, })
      )
      .with(
        "already-recorded", (): PaymentResult => ({
          outcome: prepared.outcome ?? "pending",
          reason: prepared.reason,
          target: prepared.target,
        })
      )
      .with(
        "verify", () => verifyAndRecord(
          deps, reference, prepared.target, prepared.amount
        )
      )
      .exhaustive();
  };
}

export const completeZibalPayment = createGatewayPaymentCompleter({
  prepare: (reference) => cms.operations.payments.prepareVerification({
    provider: "zibal",
    providerReference: reference,
  }),
  record: ({ captured, providerData, reference, verifiedAmountInToman, }) => cms.operations.payments.recordVerification({
    provider: "zibal",
    providerData: { ...providerData, success: captured, },
    providerReference: reference,
    verifiedAmount: verifiedAmountInToman,
  }),
  verifyAtGateway: verifyZibalPayment,
});
