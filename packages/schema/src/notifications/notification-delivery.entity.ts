import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import {
  canonicalJalaliDate,
  iranianMobileField,
  ltrTextField
} from "../fields/semantic-fields";
import { SMS_TEMPLATE_KEYS } from "./sms-template";

export const notificationDeliveryStatusSchema = z.enum([
  "pending",
  "processing",
  "sent",
  "failed",
  "uncertain"
]);

export type NotificationDeliveryStatus = z.infer<
  typeof notificationDeliveryStatusSchema
>;

export const notificationDeliveryEntity = defineEntity({
  name: "NotificationDelivery",
  fields: {
    // Admin messages have no notification; rows before P08 always have one.
    notification: field.relationship({
      nullable: true,
      payload: { index: true, label: "اعلان", },
      relationTo: "notifications",
    }),
    channel: field.select({
      defaultValue: "sms",
      labels: { sms: "پیامک", },
      payload: { index: true, label: "کانال", },
      required: true,
      values: ["sms"] as const,
    }),
    recipient: iranianMobileField({
      index: true,
      label: "گیرنده",
      required: true,
    }),
    templateKey: field.select({
      nullable: true,
      payload: { index: true, label: "قالب پیامک", },
      values: SMS_TEMPLATE_KEYS,
    }),
    tokens: field.native({
      defaultValue: {},
      payload: { label: "مقادیر قالب", type: "json", },
      schema: z.record(
        z.string(), z.string()
      ),
    }),
    provider: field.text({
      defaultValue: "kavenegar",
      maxLength: 100,
      payload: { index: true, label: "ارائه‌دهنده", },
      required: true,
      trim: true,
    }),
    status: field.select({
      defaultValue: "pending",
      labels: {
        pending: "در انتظار",
        processing: "در حال ارسال",
        sent: "ارسال‌شده",
        failed: "ناموفق",
        uncertain: "نامشخص",
      },
      payload: { index: true, label: "وضعیت", },
      required: true,
      values: notificationDeliveryStatusSchema.options,
    }),
    idempotencyKey: ltrTextField({
      index: true,
      label: "کلید تکرارناپذیری",
      maxLength: 500,
      required: true,
      unique: true,
    }),
    attempts: field.number({
      defaultValue: 0,
      integer: true,
      minimum: 0,
      payload: { label: "تعداد تلاش", },
      required: true,
      safe: true,
    }),
    claimedAt: canonicalJalaliDate(
      "claimedAt", { nullable: true, overrides: { index: true, label: "زمان دریافت", }, }
    ),
    claimedBy: ltrTextField({
      label: "دریافت‌کننده کار",
      maxLength: 200,
      nullable: true,
    }),
    nextAttemptAt: canonicalJalaliDate(
      "nextAttemptAt", { nullable: true, overrides: { index: true, label: "تلاش بعدی", }, }
    ),
    providerReference: ltrTextField({
      index: true,
      label: "شناسه ارائه‌دهنده",
      maxLength: 500,
      nullable: true,
    }),
    providerStatus: field.text({
      maxLength: 60,
      nullable: true,
      payload: { label: "وضعیت ارائه‌دهنده", },
      trim: true,
    }),
    lastError: field.textarea({
      maxLength: 2_000,
      nullable: true,
      payload: { label: "آخرین خطا", },
      trim: true,
    }),
    sentAt: canonicalJalaliDate(
      "sentAt", { nullable: true, overrides: { index: true, label: "زمان ارسال", }, }
    ),
    failedAt: canonicalJalaliDate(
      "failedAt", { nullable: true, overrides: { index: true, label: "زمان شکست نهایی", }, }
    ),
  },
});
