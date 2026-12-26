import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../fields/index";
import { customOrderStatuses } from "./custom-order.entity";
import { customOrderEventLabels, customOrderStatusLabels } from "./labels.constants";

export const customOrderEventTypes = [
  "placed",
  "deposit-attempted",
  "deposit-rejected",
  "deposit-paid",
  "design-review",
  "in-production",
  "awaiting-balance",
  "balance-attempted",
  "balance-rejected",
  "ready-to-ship",
  "shipped",
  "delivered",
  "cancelled",
  "expired",
  "file-replaced",
  "adjustment-added",
  "refunded",
] as const;

export type CustomOrderEventType = (typeof customOrderEventTypes)[number];

export const customOrderEventEntity = defineEntity({
  name: "CustomOrderEvent",
  fields: {
    customOrder: field.relationship({
      payload: { index: true, label: "سفارش اختصاصی" },
      relationTo: "custom-orders",
      required: true,
    }),
    type: field.select({
      labels: customOrderEventLabels,
      payload: { index: true, label: "چه کاری انجام شد؟" },
      required: true,
      values: customOrderEventTypes,
    }),
    fromStatus: field.select({
      labels: customOrderStatusLabels,
      nullable: true,
      payload: { label: "وضعیت قبلی" },
      values: customOrderStatuses,
    }),
    toStatus: field.select({
      labels: customOrderStatusLabels,
      nullable: true,
      payload: { label: "وضعیت تازه" },
      values: customOrderStatuses,
    }),
    actor: field.select({
      labels: { customer: "مشتری", staff: "همکار", system: "سامانه" },
      payload: { label: "نقش انجام‌دهنده" },
      required: true,
      values: ["customer", "staff", "system"] as const,
    }),
    actorId: ltrTextField({
      label: "کد داخلی انجام‌دهنده",
      nullable: true,
    }),
    actorName: field.text({
      payload: { label: "انجام‌دهنده" },
      required: true,
      trim: true,
    }),
    note: field.textarea({
      maxLength: 1_000,
      nullable: true,
      payload: { label: "توضیح" },
      trim: true,
    }),
    metadata: field.native({
      defaultValue: {},
      payload: {
        label: "اطلاعات فنی",
        required: true,
        type: "json",
      },
      schema: z.record(z.string(), z.unknown()),
    }),
  },
});
