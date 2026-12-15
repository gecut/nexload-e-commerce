import type { PayloadRequest } from "payload";

import type { CommercePolicy } from "@/modules/settings";

import { relationId } from "@/shared/lib";

import type { SummaryContext } from "./order.mapper";

export function orderSummaryContext(
  policy: CommercePolicy,
  state: { needsRefundDestination: boolean; verifying: boolean },
): SummaryContext {
  return {
    customerCancelUntil: policy.cancellation.customerCancelUntil,
    hasVerifyingAttempt: state.verifying,
    needsRefundDestination: state.needsRefundDestination,
  };
}

/** Whether a gateway verification of the order is running; the lease is ignored until the attempt is final. */
export async function hasVerifyingAttempt(req: PayloadRequest, orderId: number): Promise<boolean> {
  const verifying = await req.payload.count({
    collection: "legacy-payment-attempts",
    // The lifecycle also runs in the scheduled expiry job, which has no user; the invariant must see every attempt.
    overrideAccess: true,
    req,
    where: {
      and: [
        { "payment.order": { equals: orderId, }, },
        { status: { equals: "verifying", }, }
      ],
    },
  });

  return verifying.totalDocs > 0;
}

/** The orders among `orderIds` that have a verifying attempt, in one query. */
export async function verifyingOrderIds(req: PayloadRequest, orderIds: number[]): Promise<Set<number>> {
  if (orderIds.length === 0) return new Set();
  const attempts = await req.payload.find({
    collection: "legacy-payment-attempts",
    depth: 1,
    overrideAccess: false,
    pagination: false,
    req,
    where: {
      and: [
        { "payment.order": { in: orderIds, }, },
        { status: { equals: "verifying", }, }
      ],
    },
  });

  return new Set(attempts.docs.flatMap((attempt) => (
    typeof attempt.payment === "number" || !attempt.payment.order
      ? []
      : [relationId(attempt.payment.order)]
  )));
}
