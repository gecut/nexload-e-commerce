import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  canonicalJalaliDate,
  canonicalMoney,
  inverseJoinField,
  ltrTextField
} from "../fields/semantic-fields";

export const paymentAttemptStatuses = [
  "created",
  "redirected",
  "verifying",
  "verified",
  "failed",
  "expired",
  "cancelled",
  "rejected"
] as const;

export type PaymentAttemptStatus = (typeof paymentAttemptStatuses)[number];

export const paymentRejectionReasons = [
  "order-expired",
  "order-cancelled",
  "order-already-paid",
  "amount-mismatch",
  "session-expired"
] as const;

export const paymentRejectionReasonSchema = z.enum(paymentRejectionReasons);

export type PaymentRejectionReason = z.infer<typeof paymentRejectionReasonSchema>;

export const paymentAttemptEntity = defineEntity({
  name: "PaymentAttempt",
  fields: {
    payment: field.relationship({
      payload: { index: true, },
      relationTo: "payments",
      required: true,
    }),
    idempotencyKey: ltrTextField({
      index: true,
      label: "کلید تکرارناپذیری",
      required: true,
    }),
    provider: ltrTextField({ index: true, label: "درگاه", required: true, }),
    amount: canonicalMoney("amount"),
    authority: ltrTextField({
      index: true,
      label: "Authority",
      nullable: true,
      unique: true,
    }),
    status: field.select({
      defaultValue: "created",
      payload: { index: true, },
      values: paymentAttemptStatuses,
    }),
    rejectionReason: field.select({
      nullable: true,
      payload: { index: true, },
      values: paymentRejectionReasons,
    }),
    verifyingUntil: canonicalJalaliDate(
      "verifyingUntil", { nullable: true, overrides: { index: true, }, }
    ),
    expiresAt: canonicalJalaliDate(
      "expiresAt", { overrides: { index: true, required: true, }, }
    ),
    verifications: inverseJoinField(
      "payment-verifications", "attempt"
    ),
  },
});
