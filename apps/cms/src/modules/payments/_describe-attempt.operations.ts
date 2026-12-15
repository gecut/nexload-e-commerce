import { match, P } from "ts-pattern";

import { relationId } from "@/shared/lib";

import type { PaymentHandlers } from "./payment.types";

import { lateRejection, targetOfRef } from "./_invoice-target.service";
import { PAYMENT_SETTLEMENTS_SLUG } from "./settlement.collection";

/**
 * What the API result page needs about one SDK attempt: the target its invoice pays for, the attempt status, how
 * the shop booked it (`payment-settlements`, null until the event handler ran) and, for a refused booking, why.
 * Only the customer who owns the attempt's invoice reads it; anyone else gets `NOT_FOUND`, as for an unknown attempt.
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

  // Another customer's attempt answers as an unknown one: its existence is not revealed.
  if (input.customerId === null || relationId(invoice.owner) !== Number(input.customerId)) throw errors.NOT_FOUND();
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
