import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { customOrderStatuses } from "@repo/schema/custom-orders/custom-order";
import { computeBalance } from "@repo/schema/custom-orders/pricing";
import { match } from "ts-pattern";
import { z } from "zod";

import {
  lockOrderForUpdate,
  lockPaymentAttemptForUpdate,
  postgresTransaction,
} from "@/shared/lib";

import type { PaymentErrors } from "./payment.types";

import { type PaymentTarget, paymentTargetOf } from "./target.util";

export type VerificationReference = { provider: string; providerReference: string };

type LockErrors = Pick<PaymentErrors, "NOT_FOUND">;

type LockedOrder = NonNullable<Awaited<ReturnType<typeof lockOrderForUpdate>>>;

export type LockedCustomOrder = {
  adjustmentTotal: number
  depositAmount: number
  depositDeadline: string
  id: number
  orderTotal: number
  shippingAmount: number
  status: (typeof customOrderStatuses)[number]
};

/** The locked row of a payment target: the order of an order payment, the custom order of a custom-order payment. */
export type LockedTarget =
  | { targetType: "order"; order: LockedOrder }
  | { targetType: "custom-order"; customOrder: LockedCustomOrder; purpose: "deposit" | "balance" };

const customOrderStatusSchema = z.enum(customOrderStatuses);

/** Locks a custom order row in the caller's transaction and reads its money; null when there is no such row. */
export async function lockCustomOrderForUpdate(req: PayloadRequest, customOrderId: number): Promise<LockedCustomOrder | null> {
  const result = await postgresTransaction(req).execute<{
    adjustment_total: number | string
    deposit_amount: number | string
    deposit_deadline: string | Date
    id: number
    order_total: number | string
    shipping_amount: number | string
    status: unknown
  }>(sql`
    SELECT id, status, deposit_deadline, deposit_amount, order_total, shipping_amount, adjustment_total
    FROM custom_orders
    WHERE id = ${customOrderId}
    FOR UPDATE
  `);
  const row = result.rows[0];

  if (!row) return null;

  return {
    adjustmentTotal: Number(row.adjustment_total),
    depositAmount: Number(row.deposit_amount),
    depositDeadline: new Date(row.deposit_deadline).toISOString(),
    id: row.id,
    orderTotal: Number(row.order_total),
    shippingAmount: Number(row.shipping_amount),
    status: customOrderStatusSchema.parse(row.status),
  };
}

/** The balance of a custom order: its total, adjustments and prepaid shipping, less the captured deposit. */
async function customOrderBalance(req: PayloadRequest, customOrder: LockedCustomOrder): Promise<number> {
  const deposits = await req.payload.find({
    collection: "payments",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: {
      and: [
        { customOrder: { equals: customOrder.id, }, },
        { purpose: { equals: "deposit", }, }
      ],
    },
  });

  return computeBalance({
    adjustmentTotal: customOrder.adjustmentTotal,
    depositPaid: deposits.docs[0]?.paidAmount ?? 0,
    orderTotal: customOrder.orderTotal,
    prepaidShipping: customOrder.shippingAmount,
  });
}

/**
 * What a custom order owes now for one purpose: the deposit, or the balance after the captured deposit.
 * The balance may be zero or negative; the caller refuses such an attempt.
 */
export function customOrderAmountDue(
  req: PayloadRequest,
  customOrder: LockedCustomOrder,
  purpose: "deposit" | "balance",
): Promise<number> {
  return match(purpose)
    .with("deposit", () => Promise.resolve(customOrder.depositAmount))
    .with("balance", () => customOrderBalance(req, customOrder))
    .exhaustive();
}

/** Locks the row a payment target names; null when it is gone. */
function lockTarget(req: PayloadRequest, target: PaymentTarget): Promise<LockedTarget | null> {
  return match(target)
    .with({ targetType: "order", }, async ({ orderId, }) => {
      const order = await lockOrderForUpdate(req, orderId);

      return order ? { order, targetType: "order" as const, } : null;
    })
    .with({ targetType: "custom-order", }, async ({ customOrderId, purpose, }) => {
      const customOrder = await lockCustomOrderForUpdate(req, customOrderId);

      return customOrder ? { customOrder, purpose, targetType: "custom-order" as const, } : null;
    })
    .exhaustive();
}

/** The attempt a gateway reference names, with its payment id and target; null when none does. */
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

  if (!attempt || typeof attempt.payment === "number") return null;

  return { attemptId: attempt.id, paymentId: attempt.payment.id, target: paymentTargetOf(attempt.payment), };
}

/**
 * Locks the target row, then the attempt: the one lock order of every payment handler
 * (target -> attempt -> payment), so two handlers never deadlock. Throws NOT_FOUND when either row is gone.
 */
export async function lockTargetThenAttempt(
  req: PayloadRequest,
  errors: LockErrors,
  ids: { attemptId: number; target: PaymentTarget },
) {
  const locked = await lockTarget(req, ids.target);
  const attempt = await lockPaymentAttemptForUpdate(req, ids.attemptId);

  if (!locked || !attempt) throw errors.NOT_FOUND();

  return { attempt, locked, };
}

/** Finds the attempt a gateway reference names and locks its target, then the attempt; NOT_FOUND when none does. */
export async function lockAttemptByReference(req: PayloadRequest, errors: LockErrors, reference: VerificationReference) {
  const found = await findAttemptByReference(req, reference);

  if (!found) throw errors.NOT_FOUND();

  return { ...found, ...await lockTargetThenAttempt(req, errors, found), };
}
