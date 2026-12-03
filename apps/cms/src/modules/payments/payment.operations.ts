import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { type cmsOperations } from "@repo/contracts/cms";
import { paymentRefundProjectionSchema } from "@repo/schema";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import type {
  Payment,
  PaymentAttempt,
} from "../../generated/payload-types";

import {
  lockOrderForUpdate,
  postgresTransaction,
} from "../../lib/postgres-transaction";
import { isAdmin } from "../access";
import { hasValidCustomerAssertion } from "../customer-assertion";
import { classifySuccessfulVerification } from "./payment-verification-policy";

type PaymentHandlers = CMSOperationHandlers<typeof cmsOperations>["payments"];

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

function attemptProjection(attempt: PaymentAttempt) {
  return {
    amount: attempt.amount,
    attemptId: attempt.id,
    gatewayToken: attempt.authority ?? null,
  };
}

async function paymentOrder(
  payment: Payment,
  req: PayloadRequest,
) {
  return typeof payment.order === "number"
    ? req.payload.findByID({
      collection: "orders",
      depth: 0,
      id: payment.order,
      overrideAccess: false,
      req,
    })
    : payment.order;
}

export const paymentHandlers: PaymentHandlers = {
  async attachGatewayToken({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const attempt = await req.payload.findByID({
      collection: "payment-attempts",
      depth: 2,
      id: input.attemptId,
      overrideAccess: false,
      req,
    });

    if (
      typeof attempt.payment === "number"
      || typeof attempt.payment.order === "number"
      || relationId(attempt.payment.order.customer) !== Number(input.customerId)
    ) {
      throw errors.FORBIDDEN();
    }
    if (attempt.authority && attempt.authority !== input.gatewayToken) {
      throw errors.CONFLICT();
    }
    const updated = attempt.authority
      ? attempt
      : await req.payload.update({
        collection: "payment-attempts",
        data: {
          authority: input.gatewayToken,
          status: "redirected",
        },
        id: attempt.id,
        overrideAccess: false,
        req,
        user: req.user,
      });

    return {
      ...attemptProjection(updated),
      gatewayToken: updated.authority ?? input.gatewayToken,
    };
  },

  async createAttempt({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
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
        if (started) await commitTransaction(req);

        return attemptProjection(existingAttempt);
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
          refundedAmount: 0,
          status: "pending",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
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

      return attemptProjection(attempt);
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  async recordVerification({ errors, input, req, }) {
    const started = await initTransaction(req);

    try {
      const duplicate = await req.payload.find({
        collection: "payment-verifications",
        depth: 2,
        limit: 1,
        overrideAccess: false,
        req,
        where: {
          and: [
            { provider: { equals: input.provider, }, },
            { providerReference: { equals: input.providerReference, }, }
          ],
        },
      });
      const previous = duplicate.docs[0];

      if (previous && typeof previous.attempt !== "number") {
        const previousPayment = previous.attempt.payment;

        if (typeof previousPayment !== "number") {
          if (started) await commitTransaction(req);

          return {
            orderId: relationId(previousPayment.order),
            paymentId: previousPayment.id,
            status: previous.outcome === "succeeded" ? "succeeded" : "failed",
          };
        }
      }

      const attempts = await req.payload.find({
        collection: "payment-attempts",
        depth: 1,
        limit: 1,
        overrideAccess: false,
        req,
        where: {
          and: [
            { authority: { equals: input.providerReference, }, },
            { provider: { equals: input.provider, }, }
          ],
        },
      });
      const attempt = attempts.docs[0];

      if (!attempt || typeof attempt.payment === "number") throw errors.NOT_FOUND();

      const payment = attempt.payment;
      const orderId = relationId(payment.order);
      const order = await lockOrderForUpdate(req, orderId);

      if (!order) throw errors.NOT_FOUND();
      const locked = await postgresTransaction(req).execute<{ status: string }>(sql`
        SELECT status FROM payment_attempts WHERE id = ${attempt.id} FOR UPDATE
      `);

      if (locked.rows[0]?.status === "verified") throw errors.CONFLICT();
      if (input.verifiedAmount !== attempt.amount) throw errors.CONFLICT();

      const succeeded = input.providerData.success === true;
      const nowMs = Date.now();
      const now = new Date(nowMs).toISOString();
      const verificationDecision = succeeded
        ? classifySuccessfulVerification(order, nowMs)
        : null;

      await req.payload.create({
        collection: "payment-verifications",
        data: {
          attempt: attempt.id,
          outcome: succeeded ? "succeeded" : "failed",
          provider: input.provider,
          providerData: input.providerData,
          providerReference: input.providerReference,
          receivedAt: now,
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      await req.payload.update({
        collection: "payment-attempts",
        data: { status: succeeded ? "verified" : "failed", },
        id: attempt.id,
        overrideAccess: false,
        req,
        user: req.user,
      });
      await req.payload.update({
        collection: "payments",
        data: {
          ...(succeeded ? { paidAmount: attempt.amount, paidAt: now, } : {}),
          status: succeeded ? "paid" : "failed",
        },
        id: payment.id,
        overrideAccess: false,
        req,
        user: req.user,
      });
      if (verificationDecision === "fulfill") {
        await req.payload.update({
          collection: "orders",
          data: { status: "paid", },
          id: orderId,
          overrideAccess: false,
          req,
          user: req.user,
        });
        await req.payload.create({
          collection: "order-events",
          data: {
            actorId: input.provider,
            actorName: input.provider,
            actorType: "service",
            metadata: { paymentId: payment.id, },
            order: orderId,
            type: "paid",
          },
          overrideAccess: false,
          req,
          user: req.user,
        });
      }
      await req.payload.create({
        collection: "outbox-events",
        data: {
          aggregate: "payment",
          aggregateId: String(payment.id),
          nextAttemptAt: now,
          payload: {
            orderId,
            paymentId: payment.id,
            ...(verificationDecision === "late-confirmation" ? {} : { succeeded, }),
          },
          status: "pending",
          type: verificationDecision === "late-confirmation"
            ? "payment.late-confirmed"
            : "payment.verified",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });

      if (started) await commitTransaction(req);

      return {
        orderId,
        paymentId: payment.id,
        status: succeeded ? "succeeded" : "failed",
      };
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  async recordRefund({ errors, input, req, }) {
    const admin = req.user;

    if (!admin || !isAdmin(admin)) throw errors.FORBIDDEN();
    const started = await initTransaction(req);

    try {
      const refundAmount = input.amount;
      const payment = await req.payload.findByID({
        collection: "payments",
        depth: 0,
        id: input.paymentId,
        overrideAccess: false,
        req,
      });
      const orderId = relationId(payment.order);
      const lockedOrder = await lockOrderForUpdate(req, orderId);

      if (!lockedOrder) throw errors.NOT_FOUND();
      const locked = await postgresTransaction(req).execute<{
        paid_amount: number
        refunded_amount: number
        status: string
      }>(sql`
        SELECT paid_amount, refunded_amount, status
        FROM payments
        WHERE id = ${payment.id}
        FOR UPDATE
      `);
      const row = locked.rows[0];
      const paidAmount = Number(row?.paid_amount ?? payment.paidAmount);
      const refundedAmount = Number(row?.refunded_amount ?? payment.refundedAmount);

      if (
        !["paid", "partially-refunded"].includes(String(row?.status))
        || refundedAmount + refundAmount > paidAmount
      ) {
        throw errors.CONFLICT();
      }

      const duplicate = await req.payload.find({
        collection: "payment-refunds",
        depth: 0,
        limit: 1,
        overrideAccess: false,
        req,
        where: { providerReference: { equals: input.providerReference, }, },
      });

      if (duplicate.totalDocs > 0) throw errors.CONFLICT();

      if (input.restock) {
        if (lockedOrder.stockReleasedAt !== null) throw errors.CONFLICT();
        const priorRestock = await req.payload.count({
          collection: "payment-refunds",
          overrideAccess: false,
          req,
          where: {
            and: [
              { payment: { equals: payment.id, }, },
              { restock: { equals: true, }, },
              { outcome: { equals: "succeeded", }, }
            ],
          },
        });

        if (priorRestock.totalDocs > 0) throw errors.CONFLICT();
        const order = await paymentOrder(payment, req);
        const items = await req.payload.find({
          collection: "order-items",
          depth: 0,
          limit: 100,
          overrideAccess: false,
          req,
          where: { order: { equals: order.id, }, },
        });

        for (const item of items.docs) {
          if (!item.variant) continue;
          await postgresTransaction(req).execute(sql`
            UPDATE product_variants
            SET stock_quantity = stock_quantity + ${item.quantity}, updated_at = now()
            WHERE id = ${relationId(item.variant)}
          `);
        }
        await postgresTransaction(req).execute(sql`
          UPDATE orders
          SET stock_released_at = now(), updated_at = now()
          WHERE id = ${orderId}
        `);
      }

      const now = new Date().toISOString();
      const refund = await req.payload.create({
        collection: "payment-refunds",
        data: {
          amount: refundAmount,
          outcome: "succeeded",
          payment: payment.id,
          providerReference: input.providerReference,
          reason: input.reason,
          recordedAt: now,
          recordedBy: admin.id,
          restock: input.restock,
        },
        overrideAccess: false,
        req,
        user: req.user,
      });
      const nextRefundedAmount = refundedAmount + refundAmount;
      await req.payload.update({
        collection: "payments",
        data: {
          refundedAmount: nextRefundedAmount,
          status: nextRefundedAmount === paidAmount ? "refunded" : "partially-refunded",
        },
        id: payment.id,
        overrideAccess: false,
        req,
        user: req.user,
      });
      const order = await paymentOrder(payment, req);
      await req.payload.create({
        collection: "order-events",
        data: {
          actorId: String(admin.id),
          actorName: req.user && "firstName" in req.user
            ? [req.user.firstName, req.user.lastName].filter(Boolean).join(" ") || "مدیر"
            : "مدیر",
          actorType: "staff",
          metadata: {
            amount: refundAmount,
            providerReference: input.providerReference,
            restock: input.restock,
          },
          order: order.id,
          type: "refunded",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });

      if (started) await commitTransaction(req);

      return paymentRefundProjectionSchema.parse({
        amount: refund.amount,
        id: refund.id,
        outcome: refund.outcome,
        providerReference: refund.providerReference,
        recordedAt: refund.recordedAt,
        restock: refund.restock,
      });
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },
};
