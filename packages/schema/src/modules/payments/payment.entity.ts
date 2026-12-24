import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  canonicalJalaliDate,
  canonicalMoney,
  inverseJoinField
} from "../fields/index";

/** What a payment pays for: a storefront order, or a custom order. */
export const paymentTargetTypes = ["order", "custom-order"] as const;

export type PaymentTargetType = (typeof paymentTargetTypes)[number];

/** Which part of the target's total a payment collects: an order pays `full`; a custom order pays `deposit`, then `balance`. */
export const paymentPurposes = ["full", "deposit", "balance"] as const;

export type PaymentPurpose = (typeof paymentPurposes)[number];

export const paymentEntity = defineEntity({
  name: "Payment",
  fields: {
    targetType: field.select({
      defaultValue: "order",
      labels: { "custom-order": "سفارش اختصاصی", order: "سفارش", },
      payload: { index: true, label: "نوع سفارش", },
      required: true,
      values: paymentTargetTypes,
    }),
    purpose: field.select({
      defaultValue: "full",
      labels: { balance: "باقی‌مانده", deposit: "بیعانه", full: "کل سفارش", },
      payload: { index: true, label: "بابت", },
      required: true,
      values: paymentPurposes,
    }),
    // One payment per (target, purpose): partial unique indexes in the `baseline` migration.
    order: field.relationship({
      nullable: true,
      payload: { index: true, label: "سفارش", },
      relationTo: "orders",
      required: false,
    }),
    customOrder: field.relationship({
      nullable: true,
      payload: { index: true, label: "سفارش اختصاصی", },
      relationTo: "custom-orders",
      required: false,
    }),
    // The SDK invoice this payment collects now; a changed balance replaces it. Older invoices keep the target in `ref`.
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
