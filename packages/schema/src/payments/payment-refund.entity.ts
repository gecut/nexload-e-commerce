import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  canonicalCardNumber,
  canonicalJalaliDate,
  canonicalMoney,
  canonicalSheba,
  ltrTextField
} from "../fields/semantic-fields";

// Fields kept only so rows recorded before the refund lifecycle still load; no code writes them.
const legacyAdmin = { hidden: true, } as const;

const refundDestinationFields = {
  sheba: canonicalSheba("sheba", { nullable: true, }),
  cardNumber: canonicalCardNumber("cardNumber", { nullable: true, }),
  holderName: field.text({ maxLength: 120, nullable: true, trim: true, }),
} as const;

export const paymentRefundEntity = defineEntity({
  name: "PaymentRefund",
  fields: {
    payment: field.relationship({
      payload: { index: true, label: "پرداخت", },
      relationTo: "payments",
      required: true,
    }),
    amount: canonicalMoney("amount"),
    status: field.select({
      defaultValue: "pending",
      labels: { paid: "پرداخت‌شده", pending: "در انتظار", rejected: "ردشده", },
      payload: {
        index: true,
        label: "وضعیت",
        admin: {
          description: "در انتظار یعنی مبلغ هنوز به مشتری برنگشته است؛ پرداخت‌شده و ردشده وضعیت نهایی‌اند.",
        },
      },
      values: [
        "pending",
        "paid",
        "rejected"
      ] as const,
    }),
    cause: field.select({
      defaultValue: "other",
      labels: {
        "order-cancelled": "لغو سفارش",
        "other": "سایر",
        "return": "مرجوعی",
        "verification-incident": "رخداد پرداخت",
      },
      payload: {
        index: true,
        label: "علت",
        admin: { description: "رویدادی که این بازپرداخت را ایجاد کرده است.", },
      },
      values: [
        "order-cancelled",
        "return",
        "verification-incident",
        "other"
      ] as const,
    }),
    reason: field.textarea({ maxLength: 500, required: true, trim: true, }),
    destination: field.group({
      fields: refundDestinationFields,
      payload: { label: "مقصد بازپرداخت", },
    }),
    providerReference: ltrTextField({
      index: true,
      label: "شناسه انتقال",
      nullable: true,
      unique: true,
    }),
    transferredAt: canonicalJalaliDate(
      "transferredAt", { nullable: true, overrides: { label: "زمان انتقال", }, }
    ),
    requestedBy: field.relationship({
      nullable: true,
      payload: {
        label: "درخواست‌کننده",
        maxDepth: 1,
        admin: { description: "خالی یعنی سامانه یا مشتری این بازپرداخت را باز کرده است.", },
      },
      relationTo: "staff",
    }),
    rejectionNote: field.textarea({ maxLength: 500, nullable: true, trim: true, }),
    outcome: field.select({
      labels: { failed: "ناموفق", succeeded: "موفق", },
      payload: { admin: legacyAdmin, index: true, label: "نتیجه", },
      values: [
        "succeeded",
        "failed"
      ] as const,
    }),
    restock: field.boolean({
      defaultValue: false,
      payload: { admin: legacyAdmin, label: "بازگشت موجودی", },
    }),
    recordedBy: field.relationship({
      nullable: true,
      payload: { admin: legacyAdmin, label: "ثبت‌کننده", maxDepth: 1, },
      relationTo: "staff",
    }),
    recordedAt: canonicalJalaliDate(
      "recordedAt", { nullable: true, overrides: { admin: legacyAdmin, label: "زمان ثبت", }, }
    ),
  },
});

export const refundProjectionSchema = paymentRefundEntity.schema(({ fields, z, }) => z.object({
  amount: fields.amount,
  cause: fields.cause,
  hasDestination: z.boolean(),
  id: paymentRefundEntity.idSchema,
  status: fields.status,
  // Not derived: the providerReference field schema carries a one-way transform, which `z.encodeAsync` rejects.
  transferReference: z.string().nullable(),
  transferredAt: fields.transferredAt,
}));
