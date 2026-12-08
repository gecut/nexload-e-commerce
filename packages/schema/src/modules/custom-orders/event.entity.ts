import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../fields/index";
import { customOrderStatuses } from "./custom-order.entity";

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
      payload: { index: true, label: "نوع رویداد" },
      required: true,
      values: customOrderEventTypes,
    }),
    fromStatus: field.select({
      nullable: true,
      payload: { label: "وضعیت قبلی" },
      values: customOrderStatuses,
    }),
    toStatus: field.select({
      nullable: true,
      payload: { label: "وضعیت جدید" },
      values: customOrderStatuses,
    }),
    actor: field.select({
      payload: { label: "نوع اقدام‌کننده" },
      required: true,
      values: ["customer", "staff", "system"] as const,
    }),
    actorId: ltrTextField({
      label: "شناسه اقدام‌کننده",
      nullable: true,
    }),
    actorName: field.text({
      payload: { label: "نام اقدام‌کننده" },
      required: true,
      trim: true,
    }),
    note: field.textarea({
      maxLength: 1_000,
      nullable: true,
      payload: { label: "توضیحات" },
      trim: true,
    }),
    metadata: field.native({
      defaultValue: {},
      payload: {
        label: "فراداده",
        required: true,
        type: "json",
      },
      schema: z.record(z.string(), z.unknown()),
    }),
  },
});
