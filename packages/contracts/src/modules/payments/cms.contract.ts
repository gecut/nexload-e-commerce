import {
  orderEntity,
  paymentAttemptEntity,
  paymentEntity,
  paymentRefundEntity,
  paymentRejectionReasonSchema,
  refundProjectionSchema,
  customerEntity as userEntity
} from "@repo/schema";
import { z } from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors, moneyAmountSchema } from "../../shared/lib/index";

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
      customerId: userEntity.idSchema,
      gatewayToken: z.string().min(1),
    }),
    output: z.object({
      amount: moneyAmountSchema,
      attemptId: paymentAttemptEntity.idSchema,
      gatewayToken: z.string().min(1),
    }),
  }),
  createAttempt: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: userEntity.idSchema,
      idempotencyKey: z.uuid(),
      orderId: orderEntity.idSchema,
      provider: z.string().trim()
        .min(1),
    }),
    output: z.object({
      amount: moneyAmountSchema,
      attemptId: paymentAttemptEntity.idSchema,
      gatewayToken: z.string().min(1)
        .nullable(),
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
      orderId: orderEntity.idSchema,
      outcome: z.enum([
        "succeeded",
        "failed",
        "rejected"
      ]).nullable(),
      reason: paymentRejectionReasonSchema.nullable(),
    }),
  }),
  recordGatewayFailure: operation({
    errors: commerceOperationErrors,
    input: verificationReferenceInput,
    output: z.object({ orderId: orderEntity.idSchema, }),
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
      orderId: orderEntity.idSchema,
      paymentId: paymentEntity.idSchema,
      status: z.enum([
        "failed",
        "succeeded"
      ]),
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
