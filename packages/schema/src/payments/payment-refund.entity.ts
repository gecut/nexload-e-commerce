import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate, canonicalMoney, ltrTextField } from "../fields/semantic-fields";

export const paymentRefundEntity = defineEntity({
  name: "PaymentRefund",
  fields: {
    payment: field.relationship({
      payload: { index: true, label: "پرداخت", },
      relationTo: "payments",
      required: true,
    }),
    amount: canonicalMoney("amount"),
    providerReference: ltrTextField({
      index: true,
      label: "مرجع بازپرداخت",
      required: true,
      unique: true,
    }),
    outcome: field.select({
      labels: { failed: "ناموفق", succeeded: "موفق", },
      payload: { index: true, label: "نتیجه", },
      values: [
        "succeeded",
        "failed"
      ] as const,
    }),
    reason: field.textarea({ maxLength: 500, required: true, trim: true, }),
    restock: field.boolean({ defaultValue: false, payload: { label: "بازگشت موجودی", }, }),
    recordedBy: field.relationship({
      payload: { label: "ثبت‌کننده", maxDepth: 1, },
      relationTo: "staff",
      required: true,
    }),
    recordedAt: canonicalJalaliDate(
      "recordedAt", { overrides: { label: "زمان ثبت", required: true, }, }
    ),
  },
});

export const paymentRefundProjectionSchema = paymentRefundEntity.schema(({ fields, z, }) => z.object({
  amount: fields.amount,
  id: paymentRefundEntity.idSchema,
  outcome: fields.outcome,
  providerReference: fields.providerReference,
  recordedAt: fields.recordedAt,
  restock: fields.restock,
}));
