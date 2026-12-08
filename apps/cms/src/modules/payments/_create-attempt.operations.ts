import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import { requireCustomer } from "@/modules/auth";
import { hasVerifyingAttempt } from "@/modules/orders";
import { postgresTransaction, relationId } from "@/shared/lib";

import type { PaymentHandlers } from "./payment.types";

import { toPaymentAttemptProjection } from "./_attempt.mapper";

export const createAttemptHandler: PaymentHandlers["createAttempt"] = async ({ errors, input, req, }) => {
  await requireCustomer(req, errors, input.customerId);
  const started = await initTransaction(req);

  try {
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
      throw errors.CONFLICT();
    }

    // PAY-3: a running verification owns the order; a new attempt could be paid twice.
    if (await hasVerifyingAttempt(req, order.id)) throw errors.CONFLICT();

    const existingAttempts = await req.payload.find({
      collection: "payment-attempts",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { idempotencyKey: { equals: input.idempotencyKey, }, },
          { "payment.order": { equals: order.id, }, }
        ],
      },
    });
    const existingAttempt = existingAttempts.docs[0];

    if (existingAttempt) {
      // A replay may only resume an open attempt; a closed one points at a dead gateway session.
      if (existingAttempt.status !== "created" && existingAttempt.status !== "redirected") throw errors.CONFLICT();
      if (started) await commitTransaction(req);

      return toPaymentAttemptProjection(existingAttempt);
    }

    const payments = await req.payload.find({
      collection: "payments",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: { order: { equals: order.id, }, },
    });
    const payment = payments.docs[0] ?? await req.payload.create({
      collection: "payments",
      data: {
        amount: order.finalAmount,
        order: order.id,
        paidAmount: 0,
        purpose: "full",
        refundedAmount: 0,
        status: "pending",
        targetType: "order",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    // PAY-3: one open attempt per order.
    const expired = await req.payload.update({
      collection: "payment-attempts",
      data: { status: "expired", },
      overrideAccess: false,
      req,
      user: req.user,
      where: {
        and: [
          { payment: { equals: payment.id, }, },
          { status: { in: ["created", "redirected"], }, }
        ],
      },
    });

    // Bulk update collects per-document failures instead of throwing; an unexpired attempt must roll back.
    if (expired.errors.length > 0) {
      throw new Error("PAYMENT_ATTEMPT_EXPIRY_FAILED", {
        cause: expired.errors.map(({ id, message, }) => ({ id, message, })),
      });
    }

    const attempt = await req.payload.create({
      collection: "payment-attempts",
      data: {
        amount: payment.amount,
        expiresAt: order.paymentDeadline,
        idempotencyKey: input.idempotencyKey,
        payment: payment.id,
        provider: input.provider,
        status: "created",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    await req.payload.create({
      collection: "order-events",
      data: {
        actorId: String(input.customerId),
        actorName: `${order.customerSnapshot.firstName} ${order.customerSnapshot.lastName}`.trim(),
        actorType: "customer",
        metadata: { attemptId: attempt.id, provider: input.provider, },
        order: order.id,
        type: "payment-attempted",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });

    if (started) await commitTransaction(req);

    return toPaymentAttemptProjection(attempt);
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
};
