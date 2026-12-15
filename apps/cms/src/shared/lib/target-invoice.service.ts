import type { PayloadRequest, Where } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import { isPaymentError } from "@nexload-sdk/payment";
import { cancelInvoice, createInvoice } from "@nexload-sdk/payment/payload";
import { money } from "@nexload-sdk/persian";

import { capturedAmount, customOrderBalance, customOrderPayments } from "./custom-order-balance.service";
import { lockCustomOrderForUpdate, lockOrderForUpdate } from "./postgres-transaction.service";
import { relationId } from "./relation-id.util";
import { type InvoiceRef, invoiceRefOf, invoicesOfRefs, type InvoiceTarget } from "./target-invoice-state.service";

/** What a target owes now and until when, read under the target's row lock. */
type TargetDue = { amount: number; customerId: number; expiresAt: string | null };

/** The `payments` row of a target: an order has one `full` payment, a custom order one per purpose. */
export function paymentWhere(target: InvoiceTarget): Where {
  return match(target)
    .with({ targetType: "order", }, ({ orderId, }): Where => ({ order: { equals: orderId, }, }))
    .with({ targetType: "custom-order", }, ({ customOrderId, purpose, }): Where => ({
      and: [{ customOrder: { equals: customOrderId, }, }, { purpose: { equals: purpose, }, }],
    }))
    .exhaustive();
}

/**
 * Locks the target row and reads what it owes now: the order's `finalAmount` until `paymentDeadline`, the
 * custom order's deposit until `depositDeadline`, or its balance with no deadline. Throws when the row is gone.
 */
async function lockTargetDue(req: PayloadRequest, target: InvoiceTarget): Promise<TargetDue> {
  return match(target)
    .with({ targetType: "order", }, async ({ orderId, }): Promise<TargetDue> => {
      const locked = await lockOrderForUpdate(req, orderId);

      if (!locked) throw new Error("ORDER_NOT_FOUND");
      const order = await req.payload.findByID({ collection: "orders", depth: 0, id: orderId, overrideAccess: true, req, });

      return { amount: locked.finalAmount, customerId: relationId(order.customer), expiresAt: locked.paymentDeadline, };
    })
    .with({ targetType: "custom-order", }, async ({ customOrderId, purpose, }): Promise<TargetDue> => {
      const locked = await lockCustomOrderForUpdate(req, customOrderId);

      if (!locked) throw new Error("CUSTOM_ORDER_NOT_FOUND");
      const customOrder = await req.payload.findByID({
        collection: "custom-orders",
        depth: 0,
        id: customOrderId,
        overrideAccess: true,
        req,
      });
      const customerId = relationId(customOrder.customer);

      return match(purpose)
        .with("deposit", (): TargetDue => ({ amount: locked.depositAmount, customerId, expiresAt: locked.depositDeadline, }))
        .with("balance", async (): Promise<TargetDue> => ({
          amount: customOrderBalance(locked, capturedAmount(await customOrderPayments(req, locked.id), "deposit")),
          customerId,
          expiresAt: null,
        }))
        .exhaustive();
    })
    .exhaustive();
}

/** Runs `work` on the request's transaction, opening (and committing or rolling back) one when there is none. */
async function inTransaction<T>(req: PayloadRequest, work: () => Promise<T>): Promise<T> {
  const started = await initTransaction(req);

  try {
    const result = await work();

    if (started) await commitTransaction(req);

    return result;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

/** What the target owes now, in Toman; zero or negative when nothing is due (a balance the deposit covers). */
export function targetAmountDue(req: PayloadRequest, target: InvoiceTarget): Promise<number> {
  return inTransaction(req, async () => (await lockTargetDue(req, target)).amount);
}

/** The payment row of the target, created on first use; an unpaid payment follows the amount due now. */
async function targetPayment(req: PayloadRequest, target: InvoiceTarget, amount: number) {
  const found = await req.payload.find({
    collection: "payments",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: paymentWhere(target),
  });
  const existing = found.docs[0];

  if (!existing) {
    const key = match(target)
      .with({ targetType: "order", }, ({ orderId, }) => ({ order: orderId, purpose: "full" as const, targetType: "order" as const, }))
      .with({ targetType: "custom-order", }, ({ customOrderId, purpose, }) => ({
        customOrder: customOrderId,
        purpose,
        targetType: "custom-order" as const,
      }))
      .exhaustive();

    return req.payload.create({
      collection: "payments",
      data: { ...key, amount, paidAmount: 0, refundedAmount: 0, status: "pending", },
      overrideAccess: true,
      req,
    });
  }
  if (existing.amount === amount || existing.paidAmount > 0) return existing;

  return req.payload.update({ collection: "payments", data: { amount, }, id: existing.id, overrideAccess: true, req, });
}

/** Whether a stored invoice still matches what the target owes now. */
function invoiceMatches(
  invoice: { amount: { amount?: number | null; unit?: string | null }; expiresAt?: string | null },
  due: TargetDue,
): boolean {
  const sameAmount = invoice.amount.unit === "IRT" && invoice.amount.amount === due.amount;
  const storedExpiry = invoice.expiresAt ? Date.parse(invoice.expiresAt) : null;
  const dueExpiry = due.expiresAt ? Date.parse(due.expiresAt) : null;

  return sameAmount && storedExpiry === dueExpiry;
}

/** Thrown when the invoice being replaced was settled by the SDK in the same instant: a payment is under way. */
export class TargetInvoiceSettlingError extends Error {
  constructor(invoiceId: number) {
    super("TARGET_INVOICE_SETTLING", { cause: { invoiceId, }, });
    this.name = "TargetInvoiceSettlingError";
  }
}

/** Cancels a stale open invoice; one the SDK settled meanwhile means a payment is under way, not a server error. */
async function cancelStaleInvoice(req: PayloadRequest, invoiceId: number): Promise<void> {
  try {
    await cancelInvoice(req, String(invoiceId));
  } catch (error) {
    if (isPaymentError(error) && error.code === "INVOICE_NOT_OPEN") throw new TargetInvoiceSettlingError(invoiceId);
    throw error;
  }
}

/** A stored invoice amount in Toman; the shop writes only `IRT` invoices, so anything else is corrupt data. */
function storedToman(amount: { amount?: number | null; unit?: string | null }): number {
  if (amount.unit !== "IRT" || typeof amount.amount !== "number") throw new Error("INVOICE_AMOUNT_NOT_TOMAN");

  return amount.amount;
}

/**
 * The SDK invoice a target collects through, with the target's `payments` row linked to it. Locks the target
 * row first (target -> payment -> invoice), runs on the caller's transaction or its own.
 *
 * - An open invoice that matches the amount due (Toman, `IRT`) and the deadline is reused.
 * - An open invoice that no longer matches (a changed balance) is cancelled and replaced.
 * - A cancelled invoice is replaced. Any other status (paid, refunded) is returned as is: the target already
 *   collected through it, and the caller decides whether it is still payable.
 *
 * Throws `TARGET_NOTHING_TO_PAY` when the target owes nothing; callers check `targetAmountDue` first. Throws
 * `TargetInvoiceSettlingError` when the stale invoice it would replace was paid in the same instant.
 */
export function ensureTargetInvoice(
  req: PayloadRequest,
  target: InvoiceTarget,
): Promise<{ amount: number; invoiceId: string; paymentId: number }> {
  return inTransaction(req, async () => {
    const due = await lockTargetDue(req, target);

    if (due.amount <= 0) throw new Error("TARGET_NOTHING_TO_PAY");
    const payment = await targetPayment(req, target, due.amount);
    const linkedId = payment.invoice === null || payment.invoice === undefined ? null : relationId(payment.invoice);

    if (linkedId !== null) {
      const linked = await req.payload.findByID({
        collection: "payment-invoices",
        depth: 0,
        id: linkedId,
        overrideAccess: true,
        req,
      });
      const keep = await match(linked.status)
        .with("open", async () => {
          if (invoiceMatches(linked, due)) return true;
          await cancelStaleInvoice(req, linked.id);

          return false;
        })
        .with("cancelled", () => false)
        .with("awaiting-review", "paid", "partially-refunded", "refunded", () => true)
        .exhaustive();

      // A kept invoice answers its own amount: a paid one may differ from what the target owes now.
      if (keep) return { amount: storedToman(linked.amount), invoiceId: String(linked.id), paymentId: payment.id, };
    }
    const invoice = await createInvoice(req, {
      amount: money(due.amount, "IRT"),
      // SDK gap G-P8: `createInvoice` stores `owner` as given and Payload refuses a string id for a numeric-id
      // collection, so the numeric customer id is passed through the string-typed field. Remove with the SDK fix.
      owner: due.customerId as unknown as string,
      ref: invoiceRefOf(target),
      ...(due.expiresAt ? { expiresAt: new Date(due.expiresAt), } : {}),
    });

    await req.payload.update({
      collection: "payments",
      data: { invoice: Number(invoice.id), },
      id: payment.id,
      overrideAccess: true,
      req,
    });

    return { amount: due.amount, invoiceId: invoice.id, paymentId: payment.id, };
  });
}

/**
 * Cancels every open invoice of the refs, on the caller's transaction. An invoice that became paid meanwhile is
 * left alone: the payment still lands and the shop's late-payment handler refunds it.
 */
export async function cancelOpenInvoices(req: PayloadRequest, refs: readonly InvoiceRef[]): Promise<void> {
  const open = await invoicesOfRefs(req, refs, { status: { equals: "open", }, });

  for (const invoice of open) {
    try {
      await cancelInvoice(req, String(invoice.id));
    } catch (error) {
      if (!(isPaymentError(error) && error.code === "INVOICE_NOT_OPEN")) throw error;
    }
  }
}
