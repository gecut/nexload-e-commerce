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
  "custom-order-shipped",
  "return-approved",
  "return-rejected"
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
        "order-placed": "سفارش ثبت شد",
        "payment-confirmed": "پرداخت تأیید شد",
        "order-processing": "در حال آماده‌سازی",
        "order-shipped": "سفارش ارسال شد",
        "order-delivered": "سفارش تحویل شد",
        "order-cancelled": "سفارش لغو شد",
        "order-expired": "سفارش منقضی شد",
        "payment-not-accepted": "پرداخت ثبت نشد",
        "refund-issued": "بازگشت وجه انجام شد",
        "custom-order-deposit-paid": "سفارش اختصاصی: بیعانه پرداخت شد",
        "custom-order-balance-ready": "سفارش اختصاصی: نوبت پرداخت باقی‌مانده",
        "custom-order-shipped": "سفارش اختصاصی: ارسال شد",
        "return-approved": "درخواست بازگرداندن کالا تأیید شد",
        "return-rejected": "درخواست بازگرداندن کالا رد شد",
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
      payload: { label: "لینک اعلان", },
      trim: true,
    }),
    routeKey: field.select({
      labels: {
        "custom-order-detail": "جزئیات سفارش اختصاصی",
        "order-detail": "جزئیات سفارش",
      },
      nullable: true,
      payload: { label: "صفحه مقصد اعلان", },
      values: notificationRouteKeySchema.options,
    }),
    eventKey: field.text({
      maxLength: 500,
      payload: { index: true, label: "کد داخلی اعلان", unique: true, },
      required: true,
      trim: true,
    }),
    readAt: canonicalJalaliDate(
      "readAt", {
        nullable: true,
        // The customer's own page writes it.
        overrides: { admin: { readOnly: true, }, index: true, label: "زمانی که مشتری آن را دید", },
      }
    ),
    metadata: field.native({
      defaultValue: {},
      payload: {
        label: "اطلاعات فنی",
        required: true,
        type: "json",
      },
      schema: z.record(
        z.string(), z.unknown()
      ),
    }),
  },
});
