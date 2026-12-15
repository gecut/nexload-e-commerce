import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { cartEntity, type cartStatuses } from "@repo/schema/carts/cart";
import { customOrderStatuses } from "@repo/schema/custom-orders/custom-order";
import {
  paymentAttemptEntity,
  type PaymentAttemptStatus,
  type PaymentRejectionReason,
  paymentRejectionReasonSchema
} from "@repo/schema/payments/payment-attempt";
import { z } from "zod";

type QueryResult<Row> = { rows: Row[] };

export type PostgresTransaction = {
  execute<Row extends Record<string, unknown>>(
    query: unknown,
  ): Promise<QueryResult<Row>>
};

type TransactionSession = {
  db?: { execute?: (query: unknown) => Promise<unknown> }
};

export type LockedOrder = {
  finalAmount: number
  id: number
  paymentDeadline: string | null
  status: string
  stockReleasedAt: string | null
};

export function postgresTransaction(req: PayloadRequest): PostgresTransaction {
  const transactionId = req.transactionID;
  const session = transactionId
    ? req.payload.db.sessions?.[String(transactionId)] as TransactionSession | undefined
    : undefined;
  const database = session?.db;
  const execute = database?.execute;

  if (typeof execute !== "function") {
    throw new Error("PAYLOAD_TRANSACTION_UNAVAILABLE");
  }

  return {
    async execute<Row extends Record<string, unknown>>(query: unknown) {
      const result = await execute.call(database, query);

      if (!result || typeof result !== "object" || !("rows" in result)) {
        throw new Error("POSTGRES_QUERY_RESULT_INVALID");
      }

      return result as QueryResult<Row>;
    },
  };
}

export async function lockOrderForUpdate(
  req: PayloadRequest,
  orderId: number,
): Promise<LockedOrder | null> {
  const result = await postgresTransaction(req).execute<{
    final_amount: number | string
    id: number
    payment_deadline: string | Date | null
    status: string
    stock_released_at: string | Date | null
  }>(sql`
    SELECT id, status, final_amount, payment_deadline, stock_released_at
    FROM orders
    WHERE id = ${orderId}
    FOR UPDATE
  `);
  const row = result.rows[0];

  if (!row) return null;

  return {
    finalAmount: Number(row.final_amount),
    id: row.id,
    paymentDeadline: row.payment_deadline === null
      ? null
      : new Date(row.payment_deadline).toISOString(),
    status: row.status,
    stockReleasedAt: row.stock_released_at === null
      ? null
      : new Date(row.stock_released_at).toISOString(),
  };
}

export type LockedPaymentAttempt = {
  amount: number
  authority: string | null
  expiresAt: string
  rejectionReason: PaymentRejectionReason | null
  status: PaymentAttemptStatus
  verifyingUntil: string | null
};

/** Locks one payment attempt for the rest of the transaction; null when it does not exist. */
export async function lockPaymentAttemptForUpdate(
  req: PayloadRequest,
  attemptId: number,
): Promise<LockedPaymentAttempt | null> {
  const result = await postgresTransaction(req).execute<{
    amount: number | string
    authority: string | null
    expires_at: string | Date
    rejection_reason: unknown
    status: unknown
    verifying_until: string | Date | null
  }>(sql`
    SELECT amount, authority, expires_at, rejection_reason, status, verifying_until
    FROM legacy_payment_attempts
    WHERE id = ${attemptId}
    FOR UPDATE
  `);
  const row = result.rows[0];

  if (!row) return null;

  return {
    amount: Number(row.amount),
    authority: row.authority,
    expiresAt: new Date(row.expires_at).toISOString(),
    rejectionReason: paymentRejectionReasonSchema.nullable().parse(row.rejection_reason),
    status: paymentAttemptEntity.fields.status.schema.parse(row.status),
    verifyingUntil: row.verifying_until === null ? null : new Date(row.verifying_until).toISOString(),
  };
}

type CartStatus = (typeof cartStatuses)[number];

export type LockedCart = {
  id: number
  status: CartStatus
};

/** Locks the newest cart of a customer for the rest of the transaction; null when the customer has none. */
export async function lockNewestCartForCustomer(
  req: PayloadRequest,
  customerId: number,
): Promise<LockedCart | null> {
  const result = await postgresTransaction(req).execute<{ id: number; status: unknown }>(sql`
    SELECT id, status
    FROM carts
    WHERE customer_id = ${customerId}
    ORDER BY id DESC
    LIMIT 1
    FOR UPDATE
  `);
  const row = result.rows[0];

  if (!row) return null;

  return { id: row.id, status: cartEntity.fields.status.schema.parse(row.status), };
}

/** Locks the given carts in id order for the rest of the transaction; returns the carts that exist. */
export async function lockCartsForUpdate(
  req: PayloadRequest,
  cartIds: number[],
): Promise<LockedCart[]> {
  const sortedCartIds = [...new Set(cartIds)].sort((left, right) => left - right);

  if (sortedCartIds.length === 0) return [];
  const result = await postgresTransaction(req).execute<{ id: number; status: unknown }>(sql`
    SELECT id, status
    FROM carts
    WHERE id IN (${sql.join(sortedCartIds.map((id) => sql`${id}`), sql`, `)})
    ORDER BY id
    FOR UPDATE
  `);

  return result.rows.map((row) => ({ id: row.id, status: cartEntity.fields.status.schema.parse(row.status), }));
}

export async function lockProductsForPricing(
  req: PayloadRequest,
  productIds: number[],
): Promise<void> {
  const sortedProductIds = [...new Set(productIds)].sort((left, right) => left - right);

  if (sortedProductIds.length === 0) return;
  await postgresTransaction(req).execute(sql`
    SELECT id
    FROM products
    WHERE id IN (${sql.join(sortedProductIds.map((id) => sql`${id}`), sql`, `)})
    ORDER BY id
    FOR UPDATE
  `);
}

export async function lockDiscountForUpdate(
  req: PayloadRequest,
  discountId: number,
): Promise<void> {
  await postgresTransaction(req).execute(sql`
    SELECT id
    FROM discounts
    WHERE id = ${discountId}
    FOR UPDATE
  `);
}

export type LockedCustomOrder = {
  adjustmentTotal: number
  depositAmount: number
  depositDeadline: string
  id: number
  orderTotal: number
  shippingAmount: number
  status: (typeof customOrderStatuses)[number]
};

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

/** The next custom-order number from its own sequence in the caller's transaction: `NXC-` and eight digits. */
export async function nextCustomOrderNumber(req: PayloadRequest): Promise<string> {
  const sequence = await postgresTransaction(req).execute<{ value: unknown }>(sql`
    SELECT nextval('commerce_custom_order_number_seq')::text AS value
  `);
  const value = sequence.rows[0]?.value;

  if (typeof value !== "string") throw new Error("CUSTOM_ORDER_SEQUENCE_UNAVAILABLE");

  return `NXC-${value.padStart(8, "0")}`;
}
