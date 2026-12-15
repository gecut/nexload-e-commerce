import type { CustomOrderPaymentPurpose } from "@repo/contracts/custom-orders";
import type { PayloadRequest, Where } from "payload";

import { match } from "ts-pattern";

/** What a payment pays for: a storefront order pays `full`; a custom order pays `deposit`, then `balance`. */
export type InvoiceTarget =
  | { targetType: "order"; orderId: number; purpose: "full" }
  | { targetType: "custom-order"; customOrderId: number; purpose: CustomOrderPaymentPurpose };

/** The SDK invoice `ref` of a payment target. The type names the purpose, so one custom order has two refs. */
export type InvoiceRef = { type: "order" | "custom-order-deposit" | "custom-order-balance"; id: string };

export function invoiceRefOf(target: InvoiceTarget): InvoiceRef {
  return match(target)
    .with({ targetType: "order", }, ({ orderId, }): InvoiceRef => ({ id: String(orderId), type: "order", }))
    .with({ purpose: "deposit", targetType: "custom-order", }, ({ customOrderId, }): InvoiceRef => ({
      id: String(customOrderId),
      type: "custom-order-deposit",
    }))
    .with({ purpose: "balance", targetType: "custom-order", }, ({ customOrderId, }): InvoiceRef => ({
      id: String(customOrderId),
      type: "custom-order-balance",
    }))
    .exhaustive();
}

/** Every invoice ref of a custom order: its deposit and its balance. */
export function customOrderInvoiceRefs(customOrderId: number): InvoiceRef[] {
  return [
    invoiceRefOf({ customOrderId, purpose: "deposit", targetType: "custom-order", }),
    invoiceRefOf({ customOrderId, purpose: "balance", targetType: "custom-order", }),
  ];
}

function refsWhere(refs: readonly InvoiceRef[]): Where {
  return {
    or: refs.map((ref): Where => ({ and: [{ "ref.type": { equals: ref.type, }, }, { "ref.refId": { equals: ref.id, }, }] as Where[], })),
  };
}

/**
 * Every invoice of the refs, whatever its status: a replaced balance invoice still names its target.
 * System read: the order and custom-order lifecycles run in jobs that have no user.
 */
export async function invoicesOfRefs(
  req: PayloadRequest,
  refs: readonly InvoiceRef[],
  extra?: Where,
): Promise<Array<{ id: number; ref: { refId: string; type: string }; status: string }>> {
  if (refs.length === 0) return [];
  const found = await req.payload.find({
    collection: "payment-invoices",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    where: extra ? { and: [refsWhere(refs), extra], } : refsWhere(refs),
  });

  return found.docs.map((invoice) => ({ id: invoice.id, ref: invoice.ref, status: invoice.status, }));
}

/** The invoices among `invoiceIds` that have an SDK attempt in `verifying`. */
export async function verifyingInvoiceIds(req: PayloadRequest, invoiceIds: readonly number[]): Promise<Set<number>> {
  if (invoiceIds.length === 0) return new Set();
  const attempts = await req.payload.find({
    collection: "payment-attempts",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    select: { invoice: true, },
    where: { and: [{ invoice: { in: [...invoiceIds], }, }, { status: { equals: "verifying", }, }], },
  });

  return new Set(attempts.docs.map((attempt) => (
    typeof attempt.invoice === "number" ? attempt.invoice : attempt.invoice.id
  )));
}

/** Whether an SDK verification runs for any invoice of the refs; the lease is ignored until the attempt is final. */
export async function hasVerifyingInvoiceAttempt(req: PayloadRequest, refs: readonly InvoiceRef[]): Promise<boolean> {
  const invoices = await invoicesOfRefs(req, refs);
  const verifying = await verifyingInvoiceIds(req, invoices.map(({ id, }) => id));

  return verifying.size > 0;
}

/**
 * Whether an invoice of the refs is `paid`. Between the SDK marking an invoice paid and the shop's `onInvoicePaid`
 * handler, the target still waits for payment; it must not close in that window.
 */
export async function hasPaidInvoice(req: PayloadRequest, refs: readonly InvoiceRef[]): Promise<boolean> {
  const paid = await invoicesOfRefs(req, refs, { status: { equals: "paid", }, });

  return paid.length > 0;
}
