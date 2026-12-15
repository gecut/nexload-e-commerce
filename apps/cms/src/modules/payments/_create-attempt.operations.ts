import type { PayloadRequest, Where } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import { requireCustomer } from "@/modules/auth";

import type { PaymentHandlers } from "./payment.types";

import { toPaymentAttemptProjection } from "./_attempt.mapper";
import {
  payableCustomOrder,
  payableOrder,
  type PayableTarget,
  type TargetPaymentKey,
} from "./_payable-target.service";

type CreateAttemptArgs = Parameters<PaymentHandlers["createAttempt"]>[0];
type CreateAttemptErrors = CreateAttemptArgs["errors"];
type CreateAttemptInput = CreateAttemptArgs["input"];
type AttemptProjection = ReturnType<typeof toPaymentAttemptProjection>;

function paymentWhere(key: TargetPaymentKey): Where {
  return match(key)
    .with({ targetType: "order", }, ({ order, }): Where => ({ order: { equals: order, }, }))
    .with({ targetType: "custom-order", }, ({ customOrder, purpose, }): Where => ({
      and: [
        { customOrder: { equals: customOrder, }, },
        { purpose: { equals: purpose, }, }
      ],
    }))
    .exhaustive();
}

function attemptPaymentWhere(key: TargetPaymentKey): Where {
  return match(key)
    .with({ targetType: "order", }, ({ order, }): Where => ({ "payment.order": { equals: order, }, }))
    .with({ targetType: "custom-order", }, ({ customOrder, purpose, }): Where => ({
      and: [
        { "payment.customOrder": { equals: customOrder, }, },
        { "payment.purpose": { equals: purpose, }, }
      ],
    }))
    .exhaustive();
}

/** A replay of the same key resumes its open attempt; null when the key is new. */
async function replayedAttempt(
  req: PayloadRequest,
  errors: CreateAttemptErrors,
  idempotencyKey: string,
  key: TargetPaymentKey,
): Promise<AttemptProjection | null> {
  const existingAttempts = await req.payload.find({
    collection: "legacy-payment-attempts",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: {
      and: [
        { idempotencyKey: { equals: idempotencyKey, }, },
        attemptPaymentWhere(key)
      ],
    },
  });
  const existingAttempt = existingAttempts.docs[0];

  if (!existingAttempt) return null;
  // A replay may only resume an open attempt; a closed one points at a dead gateway session.
  if (existingAttempt.status !== "created" && existingAttempt.status !== "redirected") {
    throw errors.CONFLICT({ data: { reason: "attempt-closed", }, });
  }

  return toPaymentAttemptProjection(existingAttempt);
}

/** The payment of the target, created on the first attempt; an unpaid payment follows the amount due now. */
async function targetPayment(req: PayloadRequest, key: TargetPaymentKey, amount: number) {
  const payments = await req.payload.find({
    collection: "payments",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: paymentWhere(key),
  });
  const existing = payments.docs[0];

  if (!existing) {
    return req.payload.create({
      collection: "payments",
      data: { ...key, amount, paidAmount: 0, refundedAmount: 0, status: "pending", },
      overrideAccess: false,
      req,
      user: req.user,
    });
  }
  if (existing.amount === amount || existing.paidAmount > 0) return existing;

  return req.payload.update({
    collection: "payments",
    data: { amount, },
    id: existing.id,
    overrideAccess: false,
    req,
    user: req.user,
  });
}

/** Expires the open attempts of a payment and opens a new one. PAY-3: one open attempt per payment. */
async function openAttempt(req: PayloadRequest, input: CreateAttemptInput, payable: PayableTarget) {
  const payment = await targetPayment(req, payable.key, payable.amount);
  const expired = await req.payload.update({
    collection: "legacy-payment-attempts",
    data: { status: "expired", },
    overrideAccess: false,
    req,
    user: req.user,
    where: {
      and: [
        { payment: { equals: payment.id, }, },
        { status: { in: ["created", "redirected"], }, }
      ],
    },
  });

  // Bulk update collects per-document failures instead of throwing; an unexpired attempt must roll back.
  if (expired.errors.length > 0) {
    throw new Error("PAYMENT_ATTEMPT_EXPIRY_FAILED", {
      cause: expired.errors.map(({ id, message, }) => ({ id, message, })),
    });
  }

  const attempt = await req.payload.create({
    collection: "legacy-payment-attempts",
    data: {
      amount: payable.amount,
      expiresAt: payable.expiresAt,
      idempotencyKey: input.idempotencyKey,
      payment: payment.id,
      provider: input.provider,
      status: "created",
    },
    overrideAccess: false,
    req,
    user: req.user,
  });

  await payable.recordAttempted(attempt.id);

  return toPaymentAttemptProjection(attempt);
}

export const createAttemptHandler: PaymentHandlers["createAttempt"] = async ({ errors, input, req, }) => {
  await requireCustomer(req, errors, input.customerId);
  const started = await initTransaction(req);

  try {
    // The target row is locked first: target -> attempt -> payment, as in every payment handler.
    const payable = await match(input)
      .with({ targetType: "order", }, (orderInput) => payableOrder(req, errors, orderInput))
      .with({ targetType: "custom-order", }, (customOrderInput) => payableCustomOrder(req, errors, customOrderInput))
      .exhaustive();
    const projection = await replayedAttempt(req, errors, input.idempotencyKey, payable.key)
      ?? await openAttempt(req, input, payable);

    if (started) await commitTransaction(req);

    return projection;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
};
