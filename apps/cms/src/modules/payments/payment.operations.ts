import type { PaymentAttemptStatus } from "@repo/schema/payments/payment-attempt";
import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { type cmsOperations } from "@repo/contracts/cms";
import { paymentRefundProjectionSchema } from "@repo/schema";
import { orderEntity } from "@repo/schema/orders/order";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import type {
  Payment,
  PaymentAttempt,
} from "../../generated/payload-types";
import type { OrderStatus } from "../orders/order-lifecycle";

import { writeCmsError, writeCmsEvent } from "../../lib/logging";
import {
  lockOrderForUpdate,
  lockPaymentAttemptForUpdate,
  postgresTransaction,
} from "../../lib/postgres-transaction";
import { isAdmin } from "../access";
import { releaseOrderStock } from "../catalog/stock";
import { stockOperationError } from "../catalog/stock-errors";
import { hasValidCustomerAssertion } from "../customer-assertion";
import {
  applyOrderTransition,
  hasVerifyingAttempt,
  logOrderTransitioned,
  type TransitionRequest,
} from "../orders/order-transitions";
import {
  decidePrepare,
  VERIFYING_LEASE_MS,
} from "./payment-verification-policy";

type PaymentHandlers = CMSOperationHandlers<typeof cmsOperations>["payments"];
type PaymentErrors = Parameters<PaymentHandlers["prepareVerification"]>[0]["errors"];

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

type VerificationReference = { provider: string; providerReference: string };

/** The attempt a gateway reference names, with its payment and order ids; null when none does. */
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

  return { attemptId: attempt.id, orderId: relationId(attempt.payment.order), paymentId: attempt.payment.id, };
}

/**
 * Locks the order, then the attempt: the one lock order of every payment handler, so two handlers never deadlock.
 * Throws NOT_FOUND when either row is gone.
 */
async function lockOrderThenAttempt(
  req: PayloadRequest,
  errors: PaymentErrors,
  ids: { attemptId: number; orderId: number },
) {
  const order = await lockOrderForUpdate(req, ids.orderId);
  const attempt = await lockPaymentAttemptForUpdate(req, ids.attemptId);

  if (!order || !attempt) throw errors.NOT_FOUND();

  return { attempt, order, };
}

/** Finds the attempt a gateway reference names and locks its order, then the attempt; NOT_FOUND when none does. */
async function lockAttemptByReference(req: PayloadRequest, errors: PaymentErrors, reference: VerificationReference) {
  const found = await findAttemptByReference(req, reference);

  if (!found) throw errors.NOT_FOUND();

  return { ...found, ...await lockOrderThenAttempt(req, errors, found), };
}

async function otherAttemptStatuses(
  req: PayloadRequest,
  paymentId: number,
  attemptId: number,
): Promise<PaymentAttemptStatus[]> {
  const attempts = await req.payload.find({
    collection: "payment-attempts",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    where: {
      and: [
        { payment: { equals: paymentId, }, },
        { id: { not_equals: attemptId, }, }
      ],
    },
  });

  return attempts.docs.flatMap((attempt) => (attempt.status ? [attempt.status] : []));
}

/** The stored result of an earlier verification with the same provider reference; null when there is none. */
async function storedVerificationResult(req: PayloadRequest, reference: VerificationReference) {
  const duplicate = await req.payload.find({
    collection: "payment-verifications",
    depth: 2,
    limit: 1,
    overrideAccess: false,
    req,
    where: {
      and: [
        { provider: { equals: reference.provider, }, },
        { providerReference: { equals: reference.providerReference, }, }
      ],
    },
  });
  const previous = duplicate.docs[0];

  if (!previous || typeof previous.attempt === "number" || typeof previous.attempt.payment === "number") return null;
  const previousPayment = previous.attempt.payment;

  return {
    orderId: relationId(previousPayment.order),
    paymentId: previousPayment.id,
    status: previous.outcome === "succeeded" ? "succeeded" as const : "failed" as const,
  };
}

export const paymentHandlers: PaymentHandlers = {
  async attachGatewayToken({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const started = await initTransaction(req);

    try {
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
      // PAY-3: a concurrent createAttempt may expire this attempt; decide on the locked row.
      const { attempt: locked, } = await lockOrderThenAttempt(
        req,
        errors,
        { attemptId: attempt.id, orderId: attempt.payment.order.id, },
      );

      if (locked.authority !== null && locked.authority !== input.gatewayToken) throw errors.CONFLICT();
      if (locked.authority === null) {
        // Only an open attempt may go to the gateway; an expired one points at a dead session.
        if (locked.status !== "created") throw errors.CONFLICT();
        await req.payload.update({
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
      }
      if (started) await commitTransaction(req);

      return { ...attemptProjection(attempt), gatewayToken: input.gatewayToken, };
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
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

      return attemptProjection(attempt);
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  async listStaleVerifications({ input, req, }) {
    const attempts = await req.payload.find({
      collection: "payment-attempts",
      depth: 0,
      limit: input.limit,
      overrideAccess: false,
      req,
      sort: "verifyingUntil",
      where: {
        and: [
          { status: { equals: "verifying", }, },
          { verifyingUntil: { less_than: new Date().toISOString(), }, },
          { authority: { exists: true, }, }
        ],
      },
    });

    return attempts.docs.flatMap((attempt) => (
      attempt.authority ? [{ provider: attempt.provider, providerReference: attempt.authority, }] : []
    ));
  },

  async prepareVerification({ errors, input, req, }) {
    const started = await initTransaction(req);

    try {
      const { attempt, attemptId, order, orderId, paymentId, } = await lockAttemptByReference(req, errors, input);
      const nowMs = Date.now();
      const decision = decidePrepare({
        attempt,
        now: nowMs,
        order: { finalAmount: order.finalAmount, status: orderEntity.fields.status.schema.parse(order.status), },
        otherAttemptStatuses: await otherAttemptStatuses(req, paymentId, attemptId),
      });
      const unchanged = { amount: null, orderId, outcome: null, reason: null, };
      const result = await match(decision)
        .with({ kind: "verify", }, async () => {
          await req.payload.update({
            collection: "payment-attempts",
            data: { status: "verifying", verifyingUntil: new Date(nowMs + VERIFYING_LEASE_MS).toISOString(), },
            id: attemptId,
            overrideAccess: false,
            req,
            user: req.user,
          });

          return { ...unchanged, amount: attempt.amount, decision: "verify" as const, };
        })
        .with({ kind: "in-progress", }, () => ({ ...unchanged, decision: "in-progress" as const, }))
        .with({ kind: "already-recorded", }, ({ outcome, rejectionReason, }) => ({
          ...unchanged,
          decision: "already-recorded" as const,
          outcome,
          reason: rejectionReason,
        }))
        .with({ kind: "reject", }, async ({ reason, }) => {
          await req.payload.update({
            collection: "payment-attempts",
            data: { rejectionReason: reason, status: "rejected", },
            id: attemptId,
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
              metadata: { attemptId, reason, },
              order: orderId,
              type: "payment-rejected",
            },
            overrideAccess: false,
            req,
            user: req.user,
          });

          return { ...unchanged, decision: "reject" as const, reason, };
        })
        .exhaustive();

      if (started) await commitTransaction(req);
      if (result.decision === "reject") {
        writeCmsEvent(
          "info",
          { event: "payment.verification.rejected", orderId, reason: result.reason, },
          "Payment verification rejected before the gateway call",
        );
      }

      return result;
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  async recordGatewayFailure({ errors, input, req, }) {
    const started = await initTransaction(req);

    try {
      const { attempt, attemptId, orderId, } = await lockAttemptByReference(req, errors, input);

      // Only an attempt waiting at the gateway can fail there; any other status is already decided.
      if (attempt.status === "redirected") {
        await req.payload.update({
          collection: "payment-attempts",
          data: { status: "failed", },
          id: attemptId,
          overrideAccess: false,
          req,
          user: req.user,
        });
      }
      if (started) await commitTransaction(req);

      return { orderId, };
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  async recordVerification({ errors, input, req, }) {
    const startedAt = Date.now();
    const started = await initTransaction(req);

    try {
      const stored = await storedVerificationResult(req, input);

      if (stored) {
        if (started) await commitTransaction(req);

        return stored;
      }

      const { attempt, attemptId, orderId, paymentId, } = await lockAttemptByReference(req, errors, input);

      if (attempt.status !== "verifying") {
        // A concurrent call may have recorded this reference while this one waited for the locks.
        const recorded = await storedVerificationResult(req, input);

        if (!recorded) throw errors.CONFLICT();
        if (started) await commitTransaction(req);

        return recorded;
      }
      if (input.verifiedAmount !== attempt.amount) throw errors.CONFLICT();

      const succeeded = input.providerData.success === true;
      const now = new Date().toISOString();

      await req.payload.create({
        collection: "payment-verifications",
        data: {
          attempt: attemptId,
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
        id: attemptId,
        overrideAccess: false,
        req,
        user: req.user,
      });

      const transitionRequest: TransitionRequest = {
        actor: { kind: "system", },
        actorId: null,
        actorName: input.provider,
        orderId,
        to: "paid",
      };
      let transitionedFrom: OrderStatus | null = null;
      let incident = false;

      if (succeeded) {
        await req.payload.update({
          collection: "payments",
          data: { paidAmount: attempt.amount, paidAt: now, status: "paid", },
          id: paymentId,
          overrideAccess: false,
          req,
          user: req.user,
        });
        const transition = await applyOrderTransition(req, transitionRequest);

        if ("refused" in transition) incident = true;
        else transitionedFrom = transition.from;
      }
      await req.payload.create({
        collection: "outbox-events",
        data: {
          aggregate: "payment",
          aggregateId: String(paymentId),
          nextAttemptAt: now,
          // P06-T5 opens a refund for a captured payment the order can no longer take.
          payload: incident ? { orderId, paymentId, } : { orderId, paymentId, succeeded, },
          status: "pending",
          type: incident ? "payment.late-confirmed" : "payment.verified",
        },
        overrideAccess: false,
        req,
        user: req.user,
      });

      if (started) await commitTransaction(req);
      if (transitionedFrom) logOrderTransitioned(transitionRequest, transitionedFrom);
      if (incident) {
        writeCmsError(
          {
            durationMs: Date.now() - startedAt,
            event: "payment.verification.incident",
            orderId,
            paymentId,
          },
          new Error("PAYMENT_VERIFICATION_INCIDENT"),
          "Payment captured for an order that cannot be paid",
        );
      }

      return {
        orderId,
        paymentId,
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
        await releaseOrderStock(req, {
          actor: { id: String(admin.id), type: "staff", },
          orderId,
          reason: "refund-restock",
        });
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

      throw stockOperationError(errors, error);
    }
  },
};
