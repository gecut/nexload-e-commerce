import type { PayloadRequest } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";

import {
  applyOrderTransition,
  logOrderTransitioned,
  type OrderStatus,
  type TransitionRequest,
} from "@/modules/orders";
import {
  lockPayment,
  logRefundMilestone,
  openRefund,
  paymentStatusAfterRefund,
  SYSTEM_REFUND_ACTOR,
} from "@/modules/refunds";
import { relationId, writeCmsError } from "@/shared/lib";

import type { PaymentHandlers } from "./payment.types";

import { lockAttemptByReference, type VerificationReference } from "./_attempt-lock.service";

/** The stored result of an earlier verification with the same provider reference; null when there is none. */
async function storedVerificationResult(req: PayloadRequest, reference: VerificationReference) {
  const duplicate = await req.payload.find({
    collection: "payment-verifications",
    depth: 2,
    limit: 1,
    overrideAccess: false,
    req,
    where: {
      and: [
        { provider: { equals: reference.provider, }, },
        { providerReference: { equals: reference.providerReference, }, }
      ],
    },
  });
  const previous = duplicate.docs[0];

  if (!previous || typeof previous.attempt === "number" || typeof previous.attempt.payment === "number") return null;
  const previousPayment = previous.attempt.payment;

  // Only order payments exist until custom-order attempts are routed by target (Task 8).
  if (previousPayment.order === null || previousPayment.order === undefined) return null;

  return {
    orderId: relationId(previousPayment.order),
    paymentId: previousPayment.id,
    // A captured verification whose attempt was rejected (amount mismatch) is an incident, not a success.
    status: previous.outcome === "succeeded" && previous.attempt.status === "verified"
      ? "succeeded" as const
      : "failed" as const,
  };
}

function updateCapturedPayment(
  req: PayloadRequest,
  paymentId: number,
  data: { paidAmount: number; paidAt: string; status: "paid" | "partially-refunded" | "refunded" },
) {
  return req.payload.update({
    collection: "payments",
    data,
    id: paymentId,
    overrideAccess: false,
    req,
    user: req.user,
  });
}

export const recordVerificationHandler: PaymentHandlers["recordVerification"] = async ({ errors, input, req, }) => {
  const startedAt = Date.now();
  const started = await initTransaction(req);

  try {
    const stored = await storedVerificationResult(req, input);

    if (stored) {
      if (started) await commitTransaction(req);

      return stored;
    }

    const { attempt, attemptId, orderId, paymentId, } = await lockAttemptByReference(req, errors, input);

    if (attempt.status !== "verifying") {
      // A concurrent call may have recorded this reference while this one waited for the locks.
      const recorded = await storedVerificationResult(req, input);

      if (!recorded) throw errors.CONFLICT();
      if (started) await commitTransaction(req);

      return recorded;
    }
    const succeeded = input.providerData.success === true;
    // A captured amount that differs from the attempt is an incident; an uncaptured one is a bad request.
    const amountMismatch = input.verifiedAmount !== attempt.amount;

    if (amountMismatch && !succeeded) throw errors.CONFLICT();
    const now = new Date().toISOString();

    await req.payload.create({
      collection: "payment-verifications",
      data: {
        attempt: attemptId,
        outcome: succeeded ? "succeeded" : "failed",
        provider: input.provider,
        providerData: input.providerData,
        providerReference: input.providerReference,
        receivedAt: now,
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    await req.payload.update({
      collection: "payment-attempts",
      data: amountMismatch
        ? { rejectionReason: "amount-mismatch", status: "rejected", }
        : { status: succeeded ? "verified" : "failed", },
      id: attemptId,
      overrideAccess: false,
      req,
      user: req.user,
    });

    const transitionRequest: TransitionRequest = {
      actor: { kind: "system", },
      actorId: null,
      actorName: input.provider,
      orderId,
      to: "paid",
    };
    let transitionedFrom: OrderStatus | null = null;
    let openedRefundId: number | null = null;

    if (succeeded) {
      // The order and the attempt are locked above: the payment lock comes last (order -> attempt -> payment).
      const payment = await lockPayment(req, paymentId);

      if (!payment) throw errors.NOT_FOUND();
      // Captured money is cumulative: a second capture on the same payment never overwrites the first.
      const paidAmount = payment.paidAmount + input.verifiedAmount;
      const paidAt = payment.paidAt ?? now;
      const transition = amountMismatch ? null : await applyOrderTransition(req, transitionRequest);

      if (transition && !("refused" in transition)) {
        transitionedFrom = transition.from;
        await updateCapturedPayment(req, paymentId, { paidAmount, paidAt, status: "paid", });
      } else {
        await updateCapturedPayment(req, paymentId, {
          paidAmount,
          paidAt,
          status: paymentStatusAfterRefund(paidAmount, payment.refundedAmount),
        });
        ({ refundId: openedRefundId } = await openRefund(req, {
          amount: input.verifiedAmount,
          cause: "verification-incident",
          orderId,
          paymentId,
          reasonText: "پرداخت برای سفارشی ثبت شد که قابل پرداخت نبود.",
          actor: SYSTEM_REFUND_ACTOR,
        }));
      }
    }
    // An incident writes no payment event: the refund.opened row of openRefund carries the admin alert.
    if (openedRefundId === null) {
      await req.payload.create({
        collection: "outbox-events",
        data: {
          aggregate: "payment",
          aggregateId: String(paymentId),
          nextAttemptAt: now,
          payload: { orderId, paymentId, succeeded, },
          status: "pending",
          type: "payment.verified",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
    }

    if (started) await commitTransaction(req);
    if (transitionedFrom) logOrderTransitioned(transitionRequest, transitionedFrom);
    if (openedRefundId !== null) {
      writeCmsError(
        {
          durationMs: Date.now() - startedAt,
          event: "payment.verification.incident",
          orderId,
          paymentId,
        },
        new Error("PAYMENT_VERIFICATION_INCIDENT"),
        "Payment captured for an order that cannot be paid",
      );
      logRefundMilestone("opened", { orderId, paymentId, refundId: openedRefundId, });
    }

    return {
      orderId,
      paymentId,
      status: succeeded && !amountMismatch ? "succeeded" : "failed",
    };
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
};
