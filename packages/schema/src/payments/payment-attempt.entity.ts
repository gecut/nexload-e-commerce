import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  canonicalJalaliDate,
  canonicalMoney,
  inverseJoinField,
  ltrTextField
} from "../fields/semantic-fields";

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
      values: [
        "created",
        "redirected",
        "verified",
        "failed",
        "expired",
        "cancelled"
      ] as const,
    }),
    expiresAt: canonicalJalaliDate(
      "expiresAt", { overrides: { index: true, required: true, }, }
    ),
    verifications: inverseJoinField(
      "payment-verifications", "attempt"
    ),
  },
});
