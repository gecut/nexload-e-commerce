import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../fields/index";
import { customOrderStatuses, customOrderStatusLabels } from "./custom-order.entity";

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

const customOrderEventTypeLabels: Record<CustomOrderEventType, string> = {
  placed: "ثبت سفارش",
  "deposit-attempted": "تلاش برای پرداخت بیعانه",
  "deposit-rejected": "رد پرداخت بیعانه",
  "deposit-paid": "پرداخت بیعانه",
  "design-review": "شروع بررسی طرح",
  "in-production": "شروع تولید",
  "awaiting-balance": "درخواست تسویه حساب",
  "balance-attempted": "تلاش برای تسویه حساب",
  "balance-rejected": "رد پرداخت تسویه",
  "ready-to-ship": "آماده ارسال",
  shipped: "ارسال",
  delivered: "تحویل",
  cancelled: "لغو",
  expired: "انقضا",
  "file-replaced": "جایگزینی فایل طرح",
  "adjustment-added": "ثبت تعدیل مبلغ",
  refunded: "بازپرداخت",
};

export const customOrderEventEntity = defineEntity({
  name: "CustomOrderEvent",
  fields: {
    customOrder: field.relationship({
      payload: { index: true, label: "سفارش اختصاصی" },
      relationTo: "custom-orders",
      required: true,
    }),
    type: field.select({
      labels: customOrderEventTypeLabels,
      payload: { index: true, label: "نوع رویداد" },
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
