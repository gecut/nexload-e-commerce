import { commitTransaction, initTransaction, killTransaction } from "payload";

import { requireCustomer } from "@/modules/auth";
import { relationId } from "@/shared/lib";

import type { Payment } from "../../generated/payload-types";
import type { PaymentHandlers } from "./payment.types";

import { lockAttemptByReference, lockTargetThenAttempt } from "./_attempt-lock.service";
import { toPaymentAttemptProjection } from "./_attempt.mapper";
import { createAttemptHandler } from "./_create-attempt.operations";
import { describeAttemptHandler } from "./_describe-attempt.operations";
import { prepareVerificationHandler } from "./_prepare-verification.operations";
import { recordVerificationHandler } from "./_record-verification.operations";
import { rejectRefundHandler, settleRefundHandler } from "./_refund.operations";
import { resolveInvoiceHandler } from "./_resolve-invoice.operations";
import { paymentTargetOf } from "./target.util";

/** The customer who owns a payment's target (order or custom order, read at `depth: 2`); null when it is not populated. */
function payingCustomerId(payment: Payment): number | null {
  const owner = payment.order ?? payment.customOrder;

  return owner && typeof owner === "object" ? relationId(owner.customer) : null;
}

export const paymentHandlers: PaymentHandlers = {
  async attachGatewayToken({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const started = await initTransaction(req);

    try {
      const attempt = await req.payload.findByID({
        collection: "legacy-payment-attempts",
        depth: 2,
        id: input.attemptId,
        overrideAccess: false,
        req,
      });

      if (typeof attempt.payment === "number" || payingCustomerId(attempt.payment) !== Number(input.customerId)) {
        throw errors.FORBIDDEN();
      }
      // PAY-3: a concurrent createAttempt may expire this attempt; decide on the locked row.
      const { attempt: locked, } = await lockTargetThenAttempt(
        req,
        errors,
        { attemptId: attempt.id, target: paymentTargetOf(attempt.payment), },
      );

      if (locked.authority !== null && locked.authority !== input.gatewayToken) throw errors.CONFLICT();
      if (locked.authority === null) {
        // Only an open attempt may go to the gateway; an expired one points at a dead session.
        if (locked.status !== "created") throw errors.CONFLICT();
        await req.payload.update({
          collection: "legacy-payment-attempts",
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

      return { ...toPaymentAttemptProjection(attempt), gatewayToken: input.gatewayToken, };
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  createAttempt: createAttemptHandler,

  describeAttempt: describeAttemptHandler,

  async listStaleVerifications({ input, req, }) {
    const attempts = await req.payload.find({
      collection: "legacy-payment-attempts",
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

  prepareVerification: prepareVerificationHandler,

  async recordGatewayFailure({ errors, input, req, }) {
    const started = await initTransaction(req);

    try {
      const { attempt, attemptId, target, } = await lockAttemptByReference(req, errors, input);

      // Only an attempt waiting at the gateway can fail there; any other status is already decided.
      if (attempt.status === "redirected") {
        await req.payload.update({
          collection: "legacy-payment-attempts",
          data: { status: "failed", },
          id: attemptId,
          overrideAccess: false,
          req,
          user: req.user,
        });
      }
      if (started) await commitTransaction(req);

      return { target, };
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },

  recordVerification: recordVerificationHandler,

  rejectRefund: rejectRefundHandler,

  resolveInvoice: resolveInvoiceHandler,

  settleRefund: settleRefundHandler,
};
