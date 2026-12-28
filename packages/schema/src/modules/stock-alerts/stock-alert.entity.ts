import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate } from "../fields/index";

export const stockAlertStatuses = ["waiting", "notified", "cancelled"] as const;

export type StockAlertStatus = (typeof stockAlertStatuses)[number];

/** The word staff read for each status of an alert. */
export const stockAlertStatusLabels = {
  waiting: "منتظر موجودی",
  notified: "پیامک فرستاده شد",
  cancelled: "لغوشده",
} as const satisfies Record<StockAlertStatus, string>;

/**
 * A customer who wants to hear when a sold-out variant is back. One row per customer and variant: the collection holds
 * the unique index over both, and asking again sets the same row back to `waiting`.
 */
export const stockAlertEntity = defineEntity({
  name: "StockAlert",
  fields: {
    customer: field.relationship({
      payload: { index: true, label: "مشتری", },
      relationTo: "customers",
      required: true,
    }),
    variant: field.relationship({
      payload: { index: true, label: "مدل محصول", },
      relationTo: "product-variants",
      required: true,
    }),
    status: field.select({
      defaultValue: "waiting",
      labels: stockAlertStatusLabels,
      payload: { index: true, label: "وضعیت", },
      required: true,
      values: stockAlertStatuses,
    }),
    requestedAt: canonicalJalaliDate("requestedAt", {
      overrides: { index: true, label: "زمان درخواست", },
    }),
    notifiedAt: canonicalJalaliDate("notifiedAt", {
      nullable: true,
      overrides: { label: "زمان پیامک", },
    }),
    // Empty means that the job may try at once.
    nextAttemptAt: canonicalJalaliDate("nextAttemptAt", {
      nullable: true,
      overrides: { index: true, label: "زمان تلاش بعدی", },
    }),
  },
});
