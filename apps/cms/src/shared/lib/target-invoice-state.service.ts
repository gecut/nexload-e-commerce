import type { PayloadRequest, Where } from "payload";

import { match } from "ts-pattern";

import { PAYMENT_METHOD_TYPES } from "./payment-method-types.constants";

/** What a payment pays for: a storefront order pays `full`. */
export type InvoiceTarget = { targetType: "order"; orderId: number; purpose: "full" };

/** The SDK invoice `ref` of a payment target. */
export type InvoiceRef = { type: "order"; id: string };

export function invoiceRefOf(target: InvoiceTarget): InvoiceRef {
  return match(target)
    .with({ targetType: "order", }, ({ orderId, }): InvoiceRef => ({ id: String(orderId), type: "order", }))
    .exhaustive();
}

function refsWhere(refs: readonly InvoiceRef[]): Where {
  return {
    or: refs.map((ref): Where => ({ and: [{ "ref.type": { equals: ref.type, }, }, { "ref.refId": { equals: ref.id, }, }] as Where[], })),
  };
}

/**
 * Every invoice of the refs, whatever its status: a replaced invoice still names its target.
 * System read: the order lifecycle runs in jobs that have no user.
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
 * How long past its method's `verifyDeadlineMs` an attempt still counts as a payment in progress, as the SDK counts it.
 * A customer who pays in the last second of the provider's window comes back after it. A success later still is not
 * lost: the SDK settles it and the shop's late path refunds it.
 */
const VERIFY_WINDOW_MARGIN_MS = 5 * 60_000;

const verifyDeadlines = new Map<string, number>(
  PAYMENT_METHOD_TYPES.map((descriptor) => [descriptor.type, descriptor.timing.verifyDeadlineMs]),
);

/** The window of a type the CMS no longer registers: the largest registered one, so it never ends early. */
const LARGEST_VERIFY_DEADLINE_MS = Math.max(...verifyDeadlines.values());

type WindowAttempt = { createdAt: string; methodSnapshot: { type: string }; redirectedAt?: null | string };

/**
 * Whether an attempt still counts as a payment in progress, from the last time that its customer got the redirect.
 * The SDK keeps an attempt with an unclear outcome open for hours or days, so without a bound it would lock its target.
 */
function isWithinVerifyWindow(attempt: WindowAttempt, now: number): boolean {
  const deadline = verifyDeadlines.get(attempt.methodSnapshot.type) ?? LARGEST_VERIFY_DEADLINE_MS;

  return Date.parse(attempt.redirectedAt ?? attempt.createdAt) > now - deadline - VERIFY_WINDOW_MARGIN_MS;
}

/**
 * The invoices among `invoiceIds` with an SDK attempt in one of `statuses` that is still inside its verify window.
 * `verifying`: the customer is back from the provider and the outcome is not known. `redirected`: they are still there,
 * or left the page.
 */
async function invoiceIdsInWindow(
  req: PayloadRequest,
  invoiceIds: readonly number[],
  statuses: Array<"redirected" | "verifying">,
): Promise<Set<number>> {
  if (invoiceIds.length === 0) return new Set();
  const now = Date.now();
  const earliestStart = new Date(now - LARGEST_VERIFY_DEADLINE_MS - VERIFY_WINDOW_MARGIN_MS).toISOString();
  const attempts = await req.payload.find({
    collection: "payment-attempts",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    select: { createdAt: true, invoice: true, methodSnapshot: true, redirectedAt: true, },
    where: {
      and: [
        { invoice: { in: [...invoiceIds], }, },
        { status: { in: statuses, }, },
        { or: [{ redirectedAt: { greater_than: earliestStart, }, }, { createdAt: { greater_than: earliestStart, }, }], },
      ],
    },
  });

  return new Set(attempts.docs
    .filter((attempt) => isWithinVerifyWindow(attempt, now))
    .map((attempt) => (typeof attempt.invoice === "number" ? attempt.invoice : attempt.invoice.id)));
}

/** The invoices among `invoiceIds` whose payment is being verified. */
export function verifyingInvoiceIds(req: PayloadRequest, invoiceIds: readonly number[]): Promise<Set<number>> {
  return invoiceIdsInWindow(req, invoiceIds, ["verifying"]);
}

/** Whether an SDK verification runs for any invoice of the refs. It blocks a second payment and the closing of the target. */
export async function hasVerifyingInvoiceAttempt(req: PayloadRequest, refs: readonly InvoiceRef[]): Promise<boolean> {
  const invoices = await invoicesOfRefs(req, refs);
  const verifying = await verifyingInvoiceIds(req, invoices.map(({ id, }) => id));

  return verifying.size > 0;
}

/**
 * Whether a customer can still be at the provider with a payment for an invoice of the refs, or is just back from it.
 * A job must not close the target then: the payment would come too late and need a refund.
 */
export async function hasOpenInvoiceAttempt(req: PayloadRequest, refs: readonly InvoiceRef[]): Promise<boolean> {
  const invoices = await invoicesOfRefs(req, refs);
  const open = await invoiceIdsInWindow(req, invoices.map(({ id, }) => id), ["redirected", "verifying"]);

  return open.size > 0;
}

/**
 * Whether an invoice of the refs is `paid`. Between the SDK marking an invoice paid and the shop's `onInvoicePaid`
 * handler, the target still waits for payment; it must not close in that window.
 */
export async function hasPaidInvoice(req: PayloadRequest, refs: readonly InvoiceRef[]): Promise<boolean> {
  const paid = await invoicesOfRefs(req, refs, { status: { equals: "paid", }, });

  return paid.length > 0;
}
