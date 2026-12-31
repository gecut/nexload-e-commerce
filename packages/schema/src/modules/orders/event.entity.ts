import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { orderEventLabels } from "./labels.constants";

export const orderEventTypes = [
  "placed",
  "payment-attempted",
  "payment-rejected",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "expired",
  "refunded"
] as const;

export const orderEventEntity = defineEntity({
  name: "OrderEvent",
  fields: {
    order: field.relationship({
      payload: { index: true, label: "سفارش", },
      relationTo: "orders",
      required: true,
    }),
    type: field.select({
      labels: orderEventLabels,
      payload: { index: true, label: "چه کاری انجام شد؟", },
      values: orderEventTypes,
    }),
    actorType: field.select({
      labels: { customer: "مشتری", service: "سامانه", staff: "همکار", system: "سامانه", },
      payload: { label: "نقش انجام‌دهنده", },
      values: [
        "customer",
        "staff",
        "service",
        "system"
      ] as const,
    }),
    actorId: field.text({ nullable: true, payload: { label: "کد داخلی انجام‌دهنده", }, trim: true, }),
    actorName: field.text({ payload: { label: "انجام‌دهنده", }, required: true, trim: true, }),
    metadata: field.native({
      payload: { label: "اطلاعات فنی", type: "json", },
      schema: z.record(
        z.string(), z.unknown()
      ),
    }),
  },
});
