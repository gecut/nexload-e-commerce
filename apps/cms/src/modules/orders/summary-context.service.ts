import type { PayloadRequest } from "payload";

import type { CommercePolicy } from "@/modules/settings";

import { hasVerifyingInvoiceAttempt, invoiceRefOf, invoicesOfRefs, verifyingInvoiceIds } from "@/shared/lib";

import type { SummaryContext } from "./order.mapper";

export function orderSummaryContext(
  policy: CommercePolicy,
  state: { needsRefundDestination: boolean; takesReturns: boolean; verifying: boolean },
): SummaryContext {
  return {
    customerCancelUntil: policy.cancellation.customerCancelUntil,
    hasVerifyingAttempt: state.verifying,
    needsRefundDestination: state.needsRefundDestination,
    takesReturns: state.takesReturns,
  };
}

/** Whether an SDK gateway verification of the order is running; the lease is ignored until the attempt is final. */
export function hasVerifyingAttempt(req: PayloadRequest, orderId: number): Promise<boolean> {
  return hasVerifyingInvoiceAttempt(req, [invoiceRefOf({ orderId, purpose: "full", targetType: "order", })]);
}

/** The orders among `orderIds` that have a verifying SDK attempt, in two queries. */
export async function verifyingOrderIds(req: PayloadRequest, orderIds: number[]): Promise<Set<number>> {
  if (orderIds.length === 0) return new Set();
  const invoices = await invoicesOfRefs(
    req,
    orderIds.map((orderId) => invoiceRefOf({ orderId, purpose: "full", targetType: "order", })),
  );
  const verifying = await verifyingInvoiceIds(req, invoices.map(({ id, }) => id));

  return new Set(invoices.filter(({ id, }) => verifying.has(id)).map(({ ref, }) => Number(ref.refId)));
}
