import type { CustomOrderPaymentPurpose } from "@repo/contracts/custom-orders";
import type { PayloadRequest, Where } from "payload";

import { match } from "ts-pattern";

import { PAYMENT_METHOD_TYPES } from "./payment-method-types.constants";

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

/**
 * How long past its method's `verifyDeadlineMs` a verifying attempt still counts as a payment in progress. A customer
 * who pays in the last second of the provider's window comes back after it: the callback verify (15 s adapter
 * timeout) or the worker's next inquiry pass (`reconcileAfterMs`, 1 min for Zibal, plus its pass interval) must
 * record the success before the shop frees the target. Five minutes covers several worker passes. A success later
 * still is not lost: the SDK settles it and the shop's late path refunds it.
 */
const VERIFY_WINDOW_MARGIN_MS = 5 * 60_000;

const verifyDeadlines = new Map<string, number>(
  PAYMENT_METHOD_TYPES.map((descriptor) => [descriptor.type, descriptor.timing.verifyDeadlineMs]),
);

/** The window of a type the CMS no longer registers: the largest registered one, so it never ends early. */
const LARGEST_VERIFY_DEADLINE_MS = Math.max(...verifyDeadlines.values());

/**
 * Whether a verifying attempt still counts as a payment in progress. SDK gap G-P10: an inquiry that keeps answering
 * `pending` (Zibal, for a trackId nobody paid) never ends the attempt, so without a bound one abandoned attempt would
 * lock its target for good. Counted from `createdAt`, as the SDK counts its own verify deadline: it does not move, while
 * `updatedAt` moves on every retried reconcile pass. A `created` attempt started again later (within the SDK's
 * `attemptTtlMs`) can still be open at the provider after this window ends; a payment confirmed then takes the late path
 * and is refunded, so no money is lost.
 */
function isWithinVerifyWindow(attempt: { createdAt: string; methodSnapshot: { type: string } }, now: number): boolean {
  const deadline = verifyDeadlines.get(attempt.methodSnapshot.type) ?? LARGEST_VERIFY_DEADLINE_MS;

  return Date.parse(attempt.createdAt) > now - deadline - VERIFY_WINDOW_MARGIN_MS;
}

/** The invoices among `invoiceIds` that have an SDK attempt in `verifying` still inside its verify window. */
export async function verifyingInvoiceIds(req: PayloadRequest, invoiceIds: readonly number[]): Promise<Set<number>> {
  if (invoiceIds.length === 0) return new Set();
  const now = Date.now();
  const attempts = await req.payload.find({
    collection: "payment-attempts",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    select: { createdAt: true, invoice: true, methodSnapshot: true, },
    where: {
      and: [
        { invoice: { in: [...invoiceIds], }, },
        { status: { equals: "verifying", }, },
        { createdAt: { greater_than: new Date(now - LARGEST_VERIFY_DEADLINE_MS - VERIFY_WINDOW_MARGIN_MS).toISOString(), }, },
      ],
    },
  });

  return new Set(attempts.docs
    .filter((attempt) => isWithinVerifyWindow(attempt, now))
    .map((attempt) => (typeof attempt.invoice === "number" ? attempt.invoice : attempt.invoice.id)));
}

/**
 * Whether an SDK verification runs for any invoice of the refs; the lease is ignored until the attempt is final or
 * its verify window has passed.
 */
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
