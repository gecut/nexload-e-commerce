import type { PaymentRejectionReason, PaymentResultOutcome } from "@repo/contracts/cms";

import { match } from "ts-pattern";

import { cms } from "../../lib/cms";
import { logApiError } from "../../lib/logging";
import { verifyZibalPayment } from "./providers/zibal";
import { rialToToman } from "./rial";

// The CMS order id (`orderEntity.idSchema` accepts a number or a string).
type OrderId = number | string;

export type PaymentResult = {
  orderId: OrderId | null
  outcome: Extract<PaymentResultOutcome, "failed" | "pending" | "rejected" | "succeeded">
  reason: PaymentRejectionReason | null
};

export type GatewayPaymentDeps = {
  prepare(reference: string): Promise<{
    amount: number | null
    decision: "already-recorded" | "in-progress" | "reject" | "verify"
    orderId: OrderId
    outcome: "failed" | "rejected" | "succeeded" | null
    reason: PaymentRejectionReason | null
  }>
  record(input: {
    captured: boolean
    providerData: Record<string, unknown>
    reference: string
    verifiedAmountInToman: number
  }): Promise<{ orderId: OrderId, status: "failed" | "succeeded" }>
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
  orderId: OrderId,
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

    return { orderId: recorded.orderId, outcome: recorded.status, reason: null, };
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
        orderId,
      }, error, "Payment verification could not be recorded"
    );

    return { orderId, outcome: "pending", reason: null, };
  }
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
        "reject", (): PaymentResult => ({ orderId: prepared.orderId, outcome: "rejected", reason: prepared.reason, })
      )
      .with(
        "in-progress", (): PaymentResult => ({ orderId: prepared.orderId, outcome: "pending", reason: null, })
      )
      .with(
        "already-recorded", (): PaymentResult => ({
          orderId: prepared.orderId,
          outcome: prepared.outcome ?? "pending",
          reason: prepared.reason,
        })
      )
      .with(
        "verify", () => verifyAndRecord(
          deps, reference, prepared.orderId, prepared.amount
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
