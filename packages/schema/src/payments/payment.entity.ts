import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  canonicalJalaliDate,
  canonicalMoney,
  inverseJoinField
} from "../fields/semantic-fields";

export const paymentEntity = defineEntity({
  name: "Payment",
  fields: {
    order: field.relationship({
      payload: { index: true, unique: true, },
      relationTo: "orders",
      required: true,
    }),
    amount: canonicalMoney("amount"),
    paidAmount: canonicalMoney("paidAmount"),
    refundedAmount: canonicalMoney("refundedAmount"),
    status: field.select({
      defaultValue: "pending",
      payload: { index: true, },
      values: [
        "pending",
        "paid",
        "failed",
        "partially-refunded",
        "refunded"
      ] as const,
    }),
    paidAt: canonicalJalaliDate(
      "paidAt", { nullable: true, }
    ),
    attempts: inverseJoinField(
      "payment-attempts", "payment"
    ),
    refunds: inverseJoinField(
      "payment-refunds", "payment"
    ),
  },
});
