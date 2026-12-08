import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate } from "../fields/index";

export const notificationTypeSchema = z.enum([
  "order-placed",
  "payment-confirmed",
  "order-processing",
  "order-shipped",
  "order-delivered",
  "order-cancelled",
  "order-expired",
  "payment-not-accepted",
  "refund-issued",
  "custom-order-deposit-paid",
  "custom-order-balance-ready",
  "custom-order-shipped"
]);

export type NotificationType = z.infer<typeof notificationTypeSchema>;

export const notificationRouteKeySchema = z.enum(["order-detail", "custom-order-detail"]);

export type NotificationRouteKey = z.infer<typeof notificationRouteKeySchema>;

export const notificationEntity = defineEntity({
  name: "Notification",
  fields: {
    customer: field.relationship({
      payload: { index: true, label: "مشتری", },
      relationTo: "customers",
      required: true,
    }),
    order: field.relationship({
      nullable: true,
      payload: { index: true, label: "سفارش", },
      relationTo: "orders",
    }),
    customOrder: field.relationship({
      nullable: true,
      payload: { index: true, label: "سفارش اختصاصی", },
      relationTo: "custom-orders",
    }),
    type: field.select({
      labels: {
        "order-placed": "ثبت سفارش",
        "payment-confirmed": "تأیید پرداخت",
        "order-processing": "آماده‌سازی سفارش",
        "order-shipped": "ارسال سفارش",
        "order-delivered": "تحویل سفارش",
        "order-cancelled": "لغو سفارش",
        "order-expired": "انقضای سفارش",
        "payment-not-accepted": "پرداخت ثبت‌نشده",
        "refund-issued": "بازگشت وجه",
        "custom-order-deposit-paid": "پرداخت بیعانه سفارش اختصاصی",
        "custom-order-balance-ready": "آماده تسویه سفارش اختصاصی",
        "custom-order-shipped": "ارسال سفارش اختصاصی",
      },
      payload: { index: true, label: "نوع اعلان", },
      required: true,
      values: notificationTypeSchema.options,
    }),
    title: field.text({
      maxLength: 200,
      payload: { label: "عنوان", },
      required: true,
      trim: true,
    }),
    body: field.textarea({
      maxLength: 2_000,
      payload: { label: "متن", },
      required: true,
      trim: true,
    }),
    actionUrl: field.text({
      maxLength: 2_048,
      nullable: true,
      payload: { label: "پیوند اقدام", },
      trim: true,
    }),
    routeKey: field.select({
      labels: {
        "custom-order-detail": "جزئیات سفارش اختصاصی",
        "order-detail": "جزئیات سفارش",
      },
      nullable: true,
      payload: { label: "مسیر اقدام", },
      values: notificationRouteKeySchema.options,
    }),
    eventKey: field.text({
      maxLength: 500,
      payload: { index: true, label: "کلید رویداد", unique: true, },
      required: true,
      trim: true,
    }),
    readAt: canonicalJalaliDate(
      "readAt", { nullable: true, overrides: { index: true, label: "زمان مطالعه", }, }
    ),
    metadata: field.native({
      defaultValue: {},
      payload: {
        label: "فراداده",
        required: true,
        type: "json",
      },
      schema: z.record(
        z.string(), z.unknown()
      ),
    }),
  },
});
