import { z } from "zod";

export const SMS_TEMPLATE_KEYS = [
  "otp",
  "order-placed",
  "payment-confirmed",
  "order-processing",
  "order-shipped",
  "order-delivered",
  "order-cancelled",
  "order-expired",
  "payment-not-accepted",
  "refund-issued",
  "admin-new-order",
  "admin-order-cancelled",
  "admin-refund-required",
  "admin-low-stock",
  "admin-sms-failing",
  "admin-new-inquiry",
] as const;

export type SmsTemplateKey = (typeof SMS_TEMPLATE_KEYS)[number];

export const smsTemplateKeySchema = z.enum(SMS_TEMPLATE_KEYS);
