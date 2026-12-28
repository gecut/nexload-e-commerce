import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  canonicalJalaliDate,
  canonicalMoney,
  inverseJoinField
} from "../fields/index";

/** What a payment pays for. A shop that sells something else besides orders adds its own target here. */
export const paymentTargetTypes = ["order"] as const;

export type PaymentTargetType = (typeof paymentTargetTypes)[number];

/** Which part of the target's total a payment collects: an order pays `full`. */
export const paymentPurposes = ["full"] as const;

export type PaymentPurpose = (typeof paymentPurposes)[number];

export const paymentEntity = defineEntity({
  name: "Payment",
  fields: {
    targetType: field.select({
      defaultValue: "order",
      labels: { order: "سفارش", },
      payload: { index: true, label: "نوع سفارش", },
      required: true,
      values: paymentTargetTypes,
    }),
    purpose: field.select({
      defaultValue: "full",
      labels: { full: "کل سفارش", },
      payload: { index: true, label: "بابت", },
      required: true,
      values: paymentPurposes,
    }),
    // One payment per (target, purpose): a partial unique index in the `baseline` migration.
    order: field.relationship({
      nullable: true,
      payload: { index: true, label: "سفارش", },
      relationTo: "orders",
      required: false,
    }),
    // The SDK invoice this payment collects now; a changed amount replaces it. Older invoices keep the target in `ref`.
    invoice: field.relationship({
      nullable: true,
      payload: { index: true, label: "صورت‌حساب", unique: true, },
      relationTo: "payment-invoices",
      required: false,
    }),
    amount: canonicalMoney("amount", { overrides: { label: "مبلغ", }, }),
    paidAmount: canonicalMoney("paidAmount", { overrides: { label: "مبلغ پرداخت‌شده", }, }),
    refundedAmount: canonicalMoney("refundedAmount", { overrides: { label: "مبلغ بازگشت وجه", }, }),
    status: field.select({
      defaultValue: "pending",
      labels: {
        pending: "در انتظار پرداخت",
        paid: "پرداخت‌شده",
        failed: "ناموفق",
        "partially-refunded": "بازگشت بخشی از وجه",
        refunded: "بازگشت وجه انجام شد",
      },
      payload: { index: true, label: "وضعیت", },
      values: [
        "pending",
        "paid",
        "failed",
        "partially-refunded",
        "refunded"
      ] as const,
    }),
    paidAt: canonicalJalaliDate(
      "paidAt", { nullable: true, overrides: { label: "زمان پرداخت", }, }
    ),
    refunds: inverseJoinField(
      "order-refunds", "payment", "بازگشت وجه"
    ),
  },
});
