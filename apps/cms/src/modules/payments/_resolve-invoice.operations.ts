import type { PayloadRequest } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import { requireCustomer } from "@/modules/auth";
import {
  customOrderInvoiceRefs,
  ensureTargetInvoice,
  hasPaidInvoice,
  hasVerifyingInvoiceAttempt,
  invoiceRefOf,
  type InvoiceTarget,
  lockCustomOrderForUpdate,
  lockOrderForUpdate,
  relationId,
  targetAmountDue,
  TargetInvoiceSettlingError,
} from "@/shared/lib";

import type { PaymentHandlers } from "./payment.types";

type ResolveArgs = Parameters<PaymentHandlers["resolveInvoice"]>[0];
type ResolveErrors = ResolveArgs["errors"];

/** The contract target with numeric ids, as the CMS stores them. */
function invoiceTargetOf(target: ResolveArgs["input"]["target"]): InvoiceTarget {
  return match(target)
    .with({ targetType: "order", }, ({ orderId, }): InvoiceTarget => ({ orderId: Number(orderId), purpose: "full", targetType: "order", }))
    .with({ targetType: "custom-order", }, ({ customOrderId, purpose, }): InvoiceTarget => ({
      customOrderId: Number(customOrderId),
      purpose,
      targetType: "custom-order",
    }))
    .exhaustive();
}

/**
 * Checks the caller owns the target and locks it, then whether it takes a payment now: an order while
 * `pending-payment` before its deadline, a deposit while `awaiting-deposit` before its deadline, a balance while
 * `awaiting-balance`. Answers the target-wide invoice refs a running verification is looked up on.
 */
async function lockPayableTarget(req: PayloadRequest, errors: ResolveErrors, target: InvoiceTarget, customerId: number) {
  return match(target)
    .with({ targetType: "order", }, async ({ orderId, }) => {
      const order = await req.payload.findByID({ collection: "orders", depth: 0, id: orderId, overrideAccess: true, req, });

      if (relationId(order.customer) !== customerId) throw errors.FORBIDDEN();
      const locked = await lockOrderForUpdate(req, orderId);

      if (!locked) throw errors.NOT_FOUND();
      const payable = locked.status === "pending-payment"
        && (locked.paymentDeadline === null || Date.parse(locked.paymentDeadline) > Date.now());

      if (!payable) throw errors.CONFLICT({ data: { reason: "not-payable", }, });

      return [invoiceRefOf(target)];
    })
    .with({ targetType: "custom-order", }, async ({ customOrderId, purpose, }) => {
      const customOrder = await req.payload.findByID({
        collection: "custom-orders",
        depth: 0,
        id: customOrderId,
        overrideAccess: true,
        req,
      });

      if (relationId(customOrder.customer) !== customerId) throw errors.FORBIDDEN();
      const locked = await lockCustomOrderForUpdate(req, customOrderId);

      if (!locked) throw errors.NOT_FOUND();
      const payable = match(purpose)
        .with("deposit", () => locked.status === "awaiting-deposit" && Date.parse(locked.depositDeadline) > Date.now())
        .with("balance", () => locked.status === "awaiting-balance")
        .exhaustive();

      if (!payable) throw errors.CONFLICT({ data: { reason: "not-payable", }, });

      return customOrderInvoiceRefs(customOrderId);
    })
    .exhaustive();
}

/**
 * The open SDK invoice a customer pays a target through. Locks the target first (target -> payment -> invoice),
 * refuses a target that is not payable, owes nothing, or has a payment under way (a verifying attempt, or an
 * invoice the SDK already marked paid whose handler has not run yet), then creates or replaces the invoice.
 */
export const resolveInvoiceHandler: PaymentHandlers["resolveInvoice"] = async ({ errors, input, req, }) => {
  const customer = await requireCustomer(req, errors, input.customerId);
  const target = invoiceTargetOf(input.target);
  const started = await initTransaction(req);

  try {
    const refs = await lockPayableTarget(req, errors, target, customer.id);

    if (await hasVerifyingInvoiceAttempt(req, refs) || await hasPaidInvoice(req, [invoiceRefOf(target)])) {
      throw errors.CONFLICT({ data: { reason: "payment-in-progress", }, });
    }
    if (await targetAmountDue(req, target) <= 0) throw errors.CONFLICT({ data: { reason: "nothing-to-pay", }, });
    const { amount, invoiceId, } = await ensureTargetInvoice(req, target);

    if (started) await commitTransaction(req);

    return { amount, invoiceId, };
  } catch (error) {
    if (started) await killTransaction(req);
    // The stale invoice was paid while it was being replaced: the payment is under way.
    if (error instanceof TargetInvoiceSettlingError) throw errors.CONFLICT({ data: { reason: "payment-in-progress", }, });
    throw error;
  }
};
