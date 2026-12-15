import type { PayloadRequest } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match, P } from "ts-pattern";

import {
  applyCustomOrderTransition,
  type CustomOrderTransitionRequest,
  logCustomOrderTransitioned,
} from "@/modules/custom-orders";
import { applyOrderTransition, logOrderTransitioned, type TransitionRequest } from "@/modules/orders";
import {
  lockPayment,
  logRefundMilestone,
  openRefund,
  paymentStatusAfterRefund,
  SYSTEM_REFUND_ACTOR,
} from "@/modules/refunds";
import { writeCmsError } from "@/shared/lib";

import type { PaymentHandlers } from "./payment.types";

import { lockAttemptByReference, type VerificationReference } from "./_attempt-lock.service";
import { type PaymentTarget, paymentTargetOf } from "./target.util";

type RecordVerificationErrors = Parameters<PaymentHandlers["recordVerification"]>[0]["errors"];
type OrderTarget = Extract<PaymentTarget, { targetType: "order" }>;
type CustomOrderTarget = Extract<PaymentTarget, { targetType: "custom-order" }>;

/**
 * What applying a captured payment did to its target; `applied: false` leaves the money as an incident or for later.
 * `logTransition` writes the milestone log of the target's transition once the transaction commits.
 */
type PaymentApplication =
  | { applied: true; logTransition: () => void }
  | { applied: false };

/** The stored result of an earlier verification with the same provider reference; null when there is none. */
async function storedVerificationResult(req: PayloadRequest, reference: VerificationReference) {
  const duplicate = await req.payload.find({
    collection: "legacy-payment-verifications",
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

  return {
    paymentId: previousPayment.id,
    // A captured verification whose attempt was rejected (amount mismatch) is an incident, not a success.
    status: previous.outcome === "succeeded" && previous.attempt.status === "verified"
      ? "succeeded" as const
      : "failed" as const,
    target: paymentTargetOf(previousPayment),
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

/** The order hook: a captured order payment moves the order to `paid`; a refused move leaves an incident. */
async function applyOrderPayment(req: PayloadRequest, target: OrderTarget, provider: string): Promise<PaymentApplication> {
  const request: TransitionRequest = {
    actor: { kind: "system", },
    actorId: null,
    actorName: provider,
    orderId: target.orderId,
    to: "paid",
  };
  const transition = await applyOrderTransition(req, request);

  if ("refused" in transition) return { applied: false, };

  return { applied: true, logTransition: () => logOrderTransitioned(request, transition.from), };
}

/**
 * The custom-order hook: a captured deposit moves the custom order to `deposit-paid`, a captured balance to
 * `ready-to-ship`. A refused move (the deposit deadline passed and the order expired, or it was cancelled) leaves the
 * capture recorded; custom-order refunds happen outside the site.
 */
async function applyCustomOrderPayment(
  req: PayloadRequest,
  target: CustomOrderTarget,
  provider: string,
): Promise<PaymentApplication> {
  const request: CustomOrderTransitionRequest = {
    actor: { kind: "system", },
    actorId: null,
    actorName: provider,
    customOrderId: target.customOrderId,
    to: match(target.purpose)
      .with("deposit", () => "deposit-paid" as const)
      .with("balance", () => "ready-to-ship" as const)
      .exhaustive(),
  };
  const transition = await applyCustomOrderTransition(req, request);

  if ("refused" in transition) return { applied: false, };

  return { applied: true, logTransition: () => logCustomOrderTransitioned(request, transition), };
}

/** Opens the refund of a capture its order could not take; null for a custom order, whose refunds happen outside the site. */
function openIncidentRefund(
  req: PayloadRequest,
  target: PaymentTarget,
  capture: { amount: number; paymentId: number },
): Promise<{ orderId: number; refundId: number } | null> {
  return match(target)
    .with({ targetType: "order", }, async ({ orderId, }) => {
      const { refundId, } = await openRefund(req, {
        amount: capture.amount,
        cause: "verification-incident",
        orderId,
        paymentId: capture.paymentId,
        reasonText: "پرداخت برای سفارشی ثبت شد که قابل پرداخت نبود.",
        actor: SYSTEM_REFUND_ACTOR,
      });

      return { orderId, refundId, };
    })
    .with({ targetType: "custom-order", }, () => Promise.resolve(null))
    .exhaustive();
}

/** The `payment.verified` notification reads an order; a custom order is notified by its own lifecycle events. */
async function recordVerifiedOutbox(
  req: PayloadRequest,
  target: PaymentTarget,
  details: { now: string; paymentId: number; succeeded: boolean },
): Promise<void> {
  await match(target)
    .with({ targetType: "order", }, ({ orderId, }) => req.payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "payment",
        aggregateId: String(details.paymentId),
        nextAttemptAt: details.now,
        payload: { orderId, paymentId: details.paymentId, succeeded: details.succeeded, },
        status: "pending",
        type: "payment.verified",
      },
      overrideAccess: false,
      req,
      user: req.user,
    }))
    .with({ targetType: "custom-order", }, () => Promise.resolve(null))
    .exhaustive();
}

function targetLogFields(target: PaymentTarget) {
  return match(target)
    .with({ targetType: "order", }, ({ orderId, }) => ({ orderId, targetType: target.targetType, }))
    .with({ targetType: "custom-order", }, ({ customOrderId, purpose, }) => ({
      customOrderId,
      purpose,
      targetType: target.targetType,
    }))
    .exhaustive();
}

type Settlement = {
  incident: boolean
  logTransition: (() => void) | null
  openedRefund: { orderId: number; refundId: number } | null
};

const noSettlement: Settlement = { incident: false, logTransition: null, openedRefund: null, };

/**
 * Settles a captured payment on its target: an applied capture pays the payment; a mismatched capture, or one the
 * order could not take, is an incident with a refund; a custom-order capture its lifecycle refused is recorded.
 */
async function settleCapture(
  req: PayloadRequest,
  errors: Pick<RecordVerificationErrors, "NOT_FOUND">,
  capture: {
    amountMismatch: boolean
    now: string
    paymentId: number
    provider: string
    target: PaymentTarget
    verifiedAmount: number
  },
): Promise<Settlement> {
  const { paymentId, target, } = capture;
  // The target and the attempt are locked by the caller: the payment lock comes last (target -> attempt -> payment).
  const payment = await lockPayment(req, paymentId);

  if (!payment) throw errors.NOT_FOUND();
  // Captured money is cumulative: a second capture on the same payment never overwrites the first.
  const paidAmount = payment.paidAmount + capture.verifiedAmount;
  const paidAt = payment.paidAt ?? capture.now;
  const application = capture.amountMismatch
    ? null
    : await match(target)
      .with({ targetType: "order", }, (orderTarget) => applyOrderPayment(req, orderTarget, capture.provider))
      .with({ targetType: "custom-order", }, (customOrderTarget) => applyCustomOrderPayment(req, customOrderTarget, capture.provider))
      .exhaustive();

  return match({ application, target, })
    .with({ application: { applied: true, }, }, async ({ application: applied, }): Promise<Settlement> => {
      await updateCapturedPayment(req, paymentId, { paidAmount, paidAt, status: "paid", });

      return { ...noSettlement, logTransition: applied.logTransition, };
    })
    .with({ application: P.nullish, }, { target: { targetType: "order", }, }, async (): Promise<Settlement> => {
      await updateCapturedPayment(req, paymentId, {
        paidAmount,
        paidAt,
        status: paymentStatusAfterRefund(paidAmount, payment.refundedAmount),
      });

      return {
        ...noSettlement,
        incident: true,
        openedRefund: await openIncidentRefund(req, target, { amount: capture.verifiedAmount, paymentId, }),
      };
    })
    .with({ target: { targetType: "custom-order", }, }, async (): Promise<Settlement> => {
      // The custom-order lifecycle refused the payment: the capture is recorded, nothing else.
      await updateCapturedPayment(req, paymentId, { paidAmount, paidAt, status: "paid", });

      return noSettlement;
    })
    .exhaustive();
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

    const { attempt, attemptId, paymentId, target, } = await lockAttemptByReference(req, errors, input);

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
      collection: "legacy-payment-verifications",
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
      collection: "legacy-payment-attempts",
      data: amountMismatch
        ? { rejectionReason: "amount-mismatch", status: "rejected", }
        : { status: succeeded ? "verified" : "failed", },
      id: attemptId,
      overrideAccess: false,
      req,
      user: req.user,
    });

    const settlement = succeeded
      ? await settleCapture(req, errors, { amountMismatch, now, paymentId, provider: input.provider, target, verifiedAmount: input.verifiedAmount, })
      : noSettlement;

    // An incident writes no payment event: the refund.opened row of openRefund carries the admin alert.
    if (!settlement.incident) await recordVerifiedOutbox(req, target, { now, paymentId, succeeded, });

    if (started) await commitTransaction(req);
    settlement.logTransition?.();
    if (settlement.incident) {
      writeCmsError(
        {
          durationMs: Date.now() - startedAt,
          event: "payment.verification.incident",
          paymentId,
          ...targetLogFields(target),
        },
        new Error("PAYMENT_VERIFICATION_INCIDENT"),
        "Payment captured for a target that cannot be paid",
      );
    }
    if (settlement.openedRefund) logRefundMilestone("opened", { ...settlement.openedRefund, paymentId, });

    return {
      paymentId,
      status: succeeded && !amountMismatch ? "succeeded" : "failed",
      target,
    };
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
};
