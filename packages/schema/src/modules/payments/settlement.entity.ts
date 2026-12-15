import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney, ltrTextField } from "../fields/index";

/** How a captured SDK attempt was settled into the shop: on time, after the target closed, or with a wrong amount. */
export const paymentSettlementKinds = ["paid", "late", "mismatch"] as const;

export type PaymentSettlementKind = (typeof paymentSettlementKinds)[number];

/**
 * One row per SDK attempt whose captured money the shop has booked into `payments`. The unique `attempt`
 * makes a replayed payment event a no-op instead of adding the amount twice.
 */
export const paymentSettlementEntity = defineEntity({
  name: "PaymentSettlement",
  fields: {
    attempt: ltrTextField({ index: true, label: "تلاش پرداخت", required: true, unique: true, }),
    invoice: field.relationship({
      payload: { index: true, label: "صورت‌حساب", },
      relationTo: "payment-invoices",
      required: true,
    }),
    payment: field.relationship({
      payload: { index: true, label: "پرداخت", },
      relationTo: "payments",
      required: true,
    }),
    kind: field.select({
      labels: { late: "پس از بسته‌شدن", mismatch: "مبلغ نادرست", paid: "پرداخت‌شده", },
      payload: { index: true, label: "نوع تسویه", },
      required: true,
      values: paymentSettlementKinds,
    }),
    amount: canonicalMoney("amount"),
  },
});
