import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  canonicalCardNumber,
  canonicalJalaliDate,
  canonicalMoney,
  canonicalSheba,
  ltrTextField
} from "../fields/index";
import { refundCauseLabels, refundStatusLabels } from "./refund-labels.constants";

export const refundStatuses = ["pending", "paid", "rejected"] as const;

export const refundCauses = ["order-cancelled", "return", "verification-incident", "other"] as const;

// Fields kept only so rows recorded before the refund lifecycle still load; no code writes them.
const legacyAdmin = { hidden: true, } as const;

// Only the refund operations write a refund. The two package fields do not notice that by themselves: the group has an
// update rule of its own, and their component sees that rule, not the one of the collection.
const storedAdmin = { readOnly: true, } as const;

const refundDestinationFields = {
  sheba: canonicalSheba("sheba", { nullable: true, overrides: { admin: storedAdmin, label: "شماره شبا", }, }),
  cardNumber: canonicalCardNumber("cardNumber", { nullable: true, overrides: { admin: storedAdmin, label: "شماره کارت", }, }),
  holderName: field.text({ maxLength: 120, nullable: true, payload: { label: "نام صاحب حساب", }, trim: true, }),
} as const;

export const paymentRefundEntity = defineEntity({
  name: "PaymentRefund",
  fields: {
    payment: field.relationship({
      payload: { index: true, label: "پرداخت", },
      relationTo: "payments",
      required: true,
    }),
    amount: canonicalMoney("amount", { overrides: { label: "مبلغ", }, }),
    status: field.select({
      defaultValue: "pending",
      labels: refundStatusLabels,
      payload: {
        index: true,
        label: "وضعیت",
        admin: { description: "تا وقتی «در انتظار واریز» است، پول به مشتری نرسیده است.", },
      },
      values: refundStatuses,
    }),
    cause: field.select({
      defaultValue: "other",
      labels: refundCauseLabels,
      payload: {
        index: true,
        label: "علت",
        admin: { description: "چرا باید پول برگردد؟", },
      },
      values: refundCauses,
    }),
    reason: field.textarea({ maxLength: 500, payload: { label: "توضیح", }, required: true, trim: true, }),
    destination: field.group({
      fields: refundDestinationFields,
      payload: { label: "حساب مشتری برای بازگشت وجه", },
    }),
    providerReference: ltrTextField({
      index: true,
      label: "شماره پیگیری واریز",
      nullable: true,
      unique: true,
    }),
    transferredAt: canonicalJalaliDate(
      "transferredAt", { nullable: true, overrides: { label: "تاریخ واریز", }, }
    ),
    requestedBy: field.relationship({
      nullable: true,
      payload: {
        label: "درخواست‌کننده",
        maxDepth: 1,
        admin: { description: "اگر خالی است، مشتری یا سامانه آن را ثبت کرده است.", },
      },
      relationTo: "staff",
    }),
    rejectionNote: field.textarea({ maxLength: 500, nullable: true, payload: { label: "دلیل رد", }, trim: true, }),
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
      payload: { admin: legacyAdmin, label: "برگشت کالا به موجودی", },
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

export const refundProjectionSchema = paymentRefundEntity.schema(({ fields, }) => z.object({
  amount: fields.amount,
  cause: fields.cause,
  hasDestination: z.boolean(),
  id: paymentRefundEntity.idSchema,
  status: fields.status,
  // Not derived: the providerReference field schema carries a one-way transform, which `z.encodeAsync` rejects.
  transferReference: z.string().nullable(),
  transferredAt: fields.transferredAt,
}));
