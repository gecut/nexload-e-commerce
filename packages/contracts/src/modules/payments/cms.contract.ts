import {
  customerEntity,
  orderEntity,
  paymentAttemptEntity,
  paymentEntity,
  paymentRefundEntity,
  paymentRejectionReasonSchema,
  refundProjectionSchema
} from "@repo/schema";
import { customOrderEntity } from "@repo/schema/custom-orders/custom-order";
import { z } from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";
import { AttemptStatusSchema } from "@nexload-sdk/payment";

import { commerceOperationErrors, moneyAmountSchema } from "../../shared/lib/index";
import { customOrderPaymentPurposeSchema } from "../custom-orders/index";
import { paymentTargetSchema } from "./result.schema";

/** Why `createAttempt` refused: the target is not payable now, owes nothing, is being verified, or the replayed attempt is closed. */
const paymentAttemptConflictReasons = ["not-payable", "nothing-to-pay", "payment-in-progress", "attempt-closed"] as const;

/** Why `resolveInvoice` refused: the target is not payable now, owes nothing, or a verification is running. */
const resolveInvoiceConflictReasons = ["not-payable", "nothing-to-pay", "payment-in-progress"] as const;

/** How the shop booked a captured SDK attempt (`payment-settlements`). */
const settlementKindSchema = z.enum(["paid", "late", "mismatch"]);

const attemptCommonInput = {
  customerId: customerEntity.idSchema,
  idempotencyKey: z.uuid(),
  provider: z.string().trim()
    .min(1),
};

/** A gateway callback names its attempt by provider and the provider's reference. */
const verificationReferenceInput = z.object({
  provider: z.string().trim()
    .min(1),
  providerReference: z.string().min(1),
});

export const paymentsCmsContract = {
  attachGatewayToken: operation({
    errors: commerceOperationErrors,
    input: z.object({
      attemptId: paymentAttemptEntity.idSchema,
      customerId: customerEntity.idSchema,
      gatewayToken: z.string().min(1),
    }),
    output: z.object({
      amount: moneyAmountSchema,
      attemptId: paymentAttemptEntity.idSchema,
      gatewayToken: z.string().min(1),
    }),
  }),
  createAttempt: operation({
    errors: {
      ...commerceOperationErrors,
      CONFLICT: {
        ...commerceOperationErrors.CONFLICT,
        data: z.object({ reason: z.enum(paymentAttemptConflictReasons), }),
      },
    },
    input: z.discriminatedUnion("targetType", [
      z.object({
        ...attemptCommonInput,
        orderId: orderEntity.idSchema,
        targetType: z.literal("order"),
      }),
      z.object({
        ...attemptCommonInput,
        customOrderId: customOrderEntity.idSchema,
        purpose: customOrderPaymentPurposeSchema,
        targetType: z.literal("custom-order"),
      })
    ]),
    output: z.object({
      amount: moneyAmountSchema,
      attemptId: paymentAttemptEntity.idSchema,
      gatewayToken: z.string().min(1)
        .nullable(),
    }),
  }),
  /**
   * What the API result page needs about one SDK attempt: its target, status, how it was booked and why it was refused.
   * Only the customer who owns the attempt's invoice reads it; anyone else, or no customer, gets `NOT_FOUND`.
   */
  describeAttempt: operation({
    errors: commerceOperationErrors,
    input: z.object({
      attemptId: z.string().regex(/^\d{1,12}$/u),
      customerId: customerEntity.idSchema.nullable(),
    }),
    output: z.object({
      attemptStatus: AttemptStatusSchema,
      rejectionReason: paymentRejectionReasonSchema.nullable(),
      settlement: settlementKindSchema.nullable(),
      target: paymentTargetSchema.nullable(),
    }),
  }),
  listStaleVerifications: operation({
    errors: commerceOperationErrors,
    input: z.object({
      limit: z.number().int()
        .min(1)
        .max(50)
        .default(20),
    }),
    output: z.array(z.object({
      provider: z.string(),
      providerReference: z.string(),
    })),
  }),
  prepareVerification: operation({
    errors: commerceOperationErrors,
    input: verificationReferenceInput,
    output: z.object({
      amount: moneyAmountSchema.nullable(),
      decision: z.enum([
        "verify",
        "in-progress",
        "already-recorded",
        "reject"
      ]),
      outcome: z.enum([
        "succeeded",
        "failed",
        "rejected"
      ]).nullable(),
      reason: paymentRejectionReasonSchema.nullable(),
      target: paymentTargetSchema,
    }),
  }),
  recordGatewayFailure: operation({
    errors: commerceOperationErrors,
    input: verificationReferenceInput,
    output: z.object({ target: paymentTargetSchema, }),
  }),
  recordVerification: operation({
    errors: commerceOperationErrors,
    input: z.object({
      provider: z.string().trim()
        .min(1),
      providerData: z.record(
        z.string(), z.unknown()
      ),
      providerReference: z.string().min(1),
      verifiedAmount: moneyAmountSchema,
    }),
    output: z.object({
      paymentId: paymentEntity.idSchema,
      status: z.enum([
        "failed",
        "succeeded"
      ]),
      target: paymentTargetSchema,
    }),
  }),
  rejectRefund: operation({
    errors: commerceOperationErrors,
    input: z.object({
      note: z.string().trim()
        .min(1)
        .max(500),
      refundId: paymentRefundEntity.idSchema,
    }),
    output: refundProjectionSchema,
  }),
  /** The open SDK invoice of a payable target, created or replaced when missing or stale. */
  resolveInvoice: operation({
    errors: {
      ...commerceOperationErrors,
      CONFLICT: {
        ...commerceOperationErrors.CONFLICT,
        data: z.object({ reason: z.enum(resolveInvoiceConflictReasons), }),
      },
    },
    input: z.object({
      customerId: customerEntity.idSchema,
      target: paymentTargetSchema,
    }),
    output: z.object({
      amount: moneyAmountSchema,
      invoiceId: z.string().min(1),
    }),
  }),
  settleRefund: operation({
    errors: commerceOperationErrors,
    input: z.object({
      refundId: paymentRefundEntity.idSchema,
      transferReference: z.string().trim()
        .min(1)
        .max(100),
      transferredAt: z.iso.datetime(),
    }),
    output: refundProjectionSchema,
  }),
} as const satisfies CMSOperationsTree;
