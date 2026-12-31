import {
  customerEntity,
  paymentRefundEntity,
  paymentRejectionReasonSchema,
  refundProjectionSchema
} from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";
import { AttemptStatusSchema } from "@nexload-sdk/payment";

import { commerceOperationErrors, moneyAmountSchema } from "../../shared/lib/index";
import { paymentTargetSchema } from "./result.schema";

/** Why `resolveInvoice` refused: the target is not payable now, owes nothing, or a verification is running. */
const resolveInvoiceConflictReasons = ["not-payable", "nothing-to-pay", "payment-in-progress"] as const;

/** How the shop booked a captured SDK attempt (`payment-settlements`). */
const settlementKindSchema = z.enum(["paid", "late", "mismatch"]);

export const paymentsCmsContract = {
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
