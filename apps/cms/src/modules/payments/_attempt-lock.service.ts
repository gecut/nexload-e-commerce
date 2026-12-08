import type { PayloadRequest } from "payload";

import {
  lockOrderForUpdate,
  lockPaymentAttemptForUpdate,
  relationId,
} from "@/shared/lib";

import type { PaymentErrors } from "./payment.types";

export type VerificationReference = { provider: string; providerReference: string };

/** The attempt a gateway reference names, with its payment and order ids; null when none does. */
async function findAttemptByReference(req: PayloadRequest, reference: VerificationReference) {
  const attempts = await req.payload.find({
    collection: "payment-attempts",
    depth: 1,
    limit: 1,
    overrideAccess: false,
    req,
    where: {
      and: [
        { authority: { equals: reference.providerReference, }, },
        { provider: { equals: reference.provider, }, }
      ],
    },
  });
  const attempt = attempts.docs[0];

  // A custom-order payment has no order: the order lock path does not serve it.
  if (!attempt || typeof attempt.payment === "number" || !attempt.payment.order) return null;

  return { attemptId: attempt.id, orderId: relationId(attempt.payment.order), paymentId: attempt.payment.id, };
}

/**
 * Locks the order, then the attempt: the one lock order of every payment handler, so two handlers never deadlock.
 * Throws NOT_FOUND when either row is gone.
 */
export async function lockOrderThenAttempt(
  req: PayloadRequest,
  errors: PaymentErrors,
  ids: { attemptId: number; orderId: number },
) {
  const order = await lockOrderForUpdate(req, ids.orderId);
  const attempt = await lockPaymentAttemptForUpdate(req, ids.attemptId);

  if (!order || !attempt) throw errors.NOT_FOUND();

  return { attempt, order, };
}

/** Finds the attempt a gateway reference names and locks its order, then the attempt; NOT_FOUND when none does. */
export async function lockAttemptByReference(req: PayloadRequest, errors: PaymentErrors, reference: VerificationReference) {
  const found = await findAttemptByReference(req, reference);

  if (!found) throw errors.NOT_FOUND();

  return { ...found, ...await lockOrderThenAttempt(req, errors, found), };
}
