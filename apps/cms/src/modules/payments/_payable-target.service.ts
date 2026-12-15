import type { CustomOrderPaymentPurpose } from "@repo/contracts/custom-orders";
import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { match } from "ts-pattern";

import { hasVerifyingAttempt } from "@/modules/orders";
import { readStoreSettings } from "@/modules/settings";
import { lockCustomOrderForUpdate, postgresTransaction, relationId } from "@/shared/lib";

import type { PaymentHandlers } from "./payment.types";

import { customOrderAmountDue } from "./_attempt-lock.service";

type CreateAttemptArgs = Parameters<PaymentHandlers["createAttempt"]>[0];
type CreateAttemptErrors = CreateAttemptArgs["errors"];
type CreateAttemptInput = CreateAttemptArgs["input"];
type OrderAttemptInput = Extract<CreateAttemptInput, { targetType: "order" }>;
type CustomOrderAttemptInput = Extract<CreateAttemptInput, { targetType: "custom-order" }>;

/** The payment fields that name one target and purpose; a payment row and an attempt filter use the same pair. */
export type TargetPaymentKey =
  | { order: number; purpose: "full"; targetType: "order" }
  | { customOrder: number; purpose: CustomOrderPaymentPurpose; targetType: "custom-order" };

/** What every target path hands to the shared attempt steps once the target is locked and payable. */
export type PayableTarget = {
  amount: number
  expiresAt: string
  key: TargetPaymentKey
  recordAttempted(attemptId: number): Promise<unknown>
};

/** Locks the order and checks that it is payable now; the order path of the storefront checkout. */
export async function payableOrder(
  req: PayloadRequest,
  errors: CreateAttemptErrors,
  input: OrderAttemptInput,
): Promise<PayableTarget> {
  const order = await req.payload.findByID({
    collection: "orders",
    depth: 0,
    id: input.orderId,
    overrideAccess: false,
    req,
  });

  if (relationId(order.customer) !== Number(input.customerId)) throw errors.FORBIDDEN();

  const locked = await postgresTransaction(req).execute<{
    payment_deadline: string | Date | null
    status: string
  }>(sql`
    SELECT status, payment_deadline
    FROM orders
    WHERE id = ${order.id}
    FOR UPDATE
  `);
  const row = locked.rows[0];

  if (
    row?.status !== "pending-payment"
    || (row.payment_deadline && Date.parse(String(row.payment_deadline)) <= Date.now())
  ) {
    throw errors.CONFLICT({ data: { reason: "not-payable", }, });
  }

  // PAY-3: a running verification owns the order; a new attempt could be paid twice.
  if (await hasVerifyingAttempt(req, order.id)) throw errors.CONFLICT({ data: { reason: "payment-in-progress", }, });

  return {
    amount: order.finalAmount,
    expiresAt: order.paymentDeadline,
    key: { order: order.id, purpose: "full", targetType: "order", },
    recordAttempted: (attemptId) => req.payload.create({
      collection: "order-events",
      data: {
        actorId: String(input.customerId),
        actorName: `${order.customerSnapshot.firstName} ${order.customerSnapshot.lastName}`.trim(),
        actorType: "customer",
        metadata: { attemptId, provider: input.provider, },
        order: order.id,
        type: "payment-attempted",
      },
      overrideAccess: false,
      req,
      user: req.user,
    }),
  };
}

/** Whether a custom order in this status takes a payment of this purpose now. */
function acceptsPurpose(status: string, purpose: CustomOrderPaymentPurpose, depositDeadline: string): boolean {
  return match(purpose)
    .with("deposit", () => status === "awaiting-deposit" && Date.parse(depositDeadline) > Date.now())
    .with("balance", () => status === "awaiting-balance")
    .exhaustive();
}

async function hasVerifyingCustomOrderAttempt(req: PayloadRequest, customOrderId: number): Promise<boolean> {
  const verifying = await req.payload.count({
    collection: "legacy-payment-attempts",
    overrideAccess: false,
    req,
    where: {
      and: [
        { "payment.customOrder": { equals: customOrderId, }, },
        { status: { equals: "verifying", }, }
      ],
    },
  });

  return verifying.totalDocs > 0;
}

/**
 * Locks the custom order and checks that it owes this purpose now: a deposit while `awaiting-deposit`
 * before its deadline, a balance while `awaiting-balance`. The amount is always computed here.
 */
export async function payableCustomOrder(
  req: PayloadRequest,
  errors: CreateAttemptErrors,
  input: CustomOrderAttemptInput,
): Promise<PayableTarget> {
  const customOrder = await req.payload.findByID({
    collection: "custom-orders",
    depth: 0,
    id: input.customOrderId,
    overrideAccess: false,
    req,
  });

  if (relationId(customOrder.customer) !== Number(input.customerId)) throw errors.FORBIDDEN();
  const locked = await lockCustomOrderForUpdate(req, customOrder.id);

  if (!locked) throw errors.NOT_FOUND();
  if (!acceptsPurpose(locked.status, input.purpose, locked.depositDeadline)) {
    throw errors.CONFLICT({ data: { reason: "not-payable", }, });
  }
  // PAY-3: a running verification owns the custom order; a new attempt could be paid twice.
  if (await hasVerifyingCustomOrderAttempt(req, locked.id)) {
    throw errors.CONFLICT({ data: { reason: "payment-in-progress", }, });
  }
  const amount = await customOrderAmountDue(req, locked, input.purpose);

  if (amount <= 0) throw errors.CONFLICT({ data: { reason: "nothing-to-pay", }, });
  const expiresAt = await match(input.purpose)
    .with("deposit", () => Promise.resolve(locked.depositDeadline))
    .with("balance", async () => {
      // A balance has no deadline: the attempt lives as long as a checkout payment session.
      const settings = await readStoreSettings(req);

      return new Date(Date.now() + settings.paymentTimeoutMinutes * 60_000).toISOString();
    })
    .exhaustive();

  return {
    amount,
    expiresAt,
    key: { customOrder: locked.id, purpose: input.purpose, targetType: "custom-order", },
    recordAttempted: (attemptId) => req.payload.create({
      collection: "custom-order-events",
      data: {
        actor: "customer",
        actorId: String(input.customerId),
        actorName: `${customOrder.customerSnapshot.firstName} ${customOrder.customerSnapshot.lastName}`.trim(),
        customOrder: locked.id,
        metadata: { attemptId, provider: input.provider, },
        type: match(input.purpose)
          .with("deposit", () => "deposit-attempted" as const)
          .with("balance", () => "balance-attempted" as const)
          .exhaustive(),
      },
      // Deliberate overrideAccess exception: custom-order events have no create access; the customer is checked above.
      overrideAccess: true,
      req,
    }),
  };
}
