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
  "custom-order-deposit-paid",
  "custom-order-balance-ready",
  "custom-order-shipped",
  "admin-new-order",
  "admin-order-cancelled",
  "admin-refund-required",
  "admin-low-stock",
  "admin-sms-failing",
  "admin-new-inquiry",
] as const;

export type SmsTemplateKey = (typeof SMS_TEMPLATE_KEYS)[number];

export const smsTemplateKeySchema = z.enum(SMS_TEMPLATE_KEYS);

/** The admin label of each template event; the settings entity and the admin panel show the same text. */
export const smsTemplateLabels: Record<SmsTemplateKey, string> = {
  otp: "کد ورود",
  "order-placed": "ثبت سفارش",
  "payment-confirmed": "تأیید پرداخت",
  "order-processing": "آماده‌سازی سفارش",
  "order-shipped": "ارسال سفارش",
  "order-delivered": "تحویل سفارش",
  "order-cancelled": "لغو سفارش",
  "order-expired": "پایان مهلت پرداخت",
  "payment-not-accepted": "پرداخت ثبت نشد",
  "refund-issued": "بازگشت وجه",
  "custom-order-deposit-paid": "سفارش اختصاصی: پرداخت بیعانه",
  "custom-order-balance-ready": "سفارش اختصاصی: نوبت پرداخت باقی‌مانده",
  "custom-order-shipped": "سفارش اختصاصی: ارسال",
  "admin-new-order": "مدیر: سفارش تازه",
  "admin-order-cancelled": "مدیر: لغو سفارش",
  "admin-refund-required": "مدیر: نیاز به بازگشت وجه",
  "admin-low-stock": "مدیر: کمبود موجودی",
  "admin-sms-failing": "مدیر: خطای ارسال پیامک",
  "admin-new-inquiry": "مدیر: پیام تازه",
};

/** The label for a stored key, or the key itself: the log also keeps messages of templates that no longer exist. */
export function smsTemplateText(key: string): string {
  const known = smsTemplateKeySchema.safeParse(key);

  return known.success ? smsTemplateLabels[known.data] : key;
}

const smsTokenValue = z.string().min(1);

/** The tokens of one template message, as built for the provider and stored on its delivery. */
export const smsTokensSchema = z.object({
  token: smsTokenValue,
  token10: smsTokenValue.optional(),
  token2: smsTokenValue.optional(),
  token20: smsTokenValue.optional(),
  token3: smsTokenValue.optional(),
});

export type SmsTokens = z.infer<typeof smsTokensSchema>;

/** Every result of one template send: the provider answers plus a send the settings skipped. */
const SMS_SEND_RESULT_KINDS = ["sent", "refused", "unreachable", "uncertain", "skipped"] as const;

export type SmsSendResultKind = (typeof SMS_SEND_RESULT_KINDS)[number];

export const smsSendResultKindSchema = z.enum(SMS_SEND_RESULT_KINDS);
