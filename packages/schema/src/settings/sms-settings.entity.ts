import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { iranianMobileField, ltrTextField } from "../fields/semantic-fields";
import { SMS_TEMPLATE_KEYS, type SmsTemplateKey } from "../notifications/sms-template";

export const smsSettingsBounds = {
  adminPhones: { maxRows: 10, },
  apiKey: { maxLength: 1000, },
  dailyLimitPerPhone: { minimum: 1, maximum: 100, },
  templateName: { maxLength: 60, },
} as const;

export const smsSettingsDefaults = {
  enabled: false,
  dailyLimitPerPhone: 10,
} as const;

const eventLabels: Record<SmsTemplateKey, string> = {
  otp: "کد ورود",
  "order-placed": "ثبت سفارش",
  "payment-confirmed": "تأیید پرداخت",
  "order-processing": "آماده‌سازی سفارش",
  "order-shipped": "ارسال سفارش",
  "order-delivered": "تحویل سفارش",
  "order-cancelled": "لغو سفارش",
  "order-expired": "انقضای سفارش",
  "payment-not-accepted": "پذیرفته‌نشدن پرداخت",
  "refund-issued": "بازپرداخت وجه",
  "admin-new-order": "مدیر: سفارش جدید",
  "admin-order-cancelled": "مدیر: لغو سفارش",
  "admin-refund-required": "مدیر: نیاز به بازپرداخت",
  "admin-low-stock": "مدیر: کمبود موجودی",
  "admin-sms-failing": "مدیر: خطای ارسال پیامک",
  "admin-new-inquiry": "مدیر: پیام تماس جدید",
};

/** The `events` sub-group name of a template key: the key in camelCase. */
export function smsEventFieldName(key: SmsTemplateKey): string {
  return key.replace(/-([a-z])/gu, (_, letter: string) => letter.toUpperCase());
}

const eventGroup = (key: SmsTemplateKey) => field.group({
  payload: { label: eventLabels[key], },
  fields: {
    enabled: field.boolean({
      defaultValue: false,
      payload: { label: "ارسال فعال است", },
    }),
    // Spec §11: the template name defaults to the key; an admin may clear it to stop this event.
    templateName: ltrTextField({
      defaultValue: key,
      label: "نام قالب در کاوه‌نگار",
      maxLength: smsSettingsBounds.templateName.maxLength,
      nullable: true,
    }),
  },
});

export const smsSettingsEntity = defineEntity({
  name: "SmsSettings",
  fields: {
    enabled: field.boolean({
      defaultValue: smsSettingsDefaults.enabled,
      payload: {
        label: "ارسال پیامک فعال است",
        admin: { description: "اگر خاموش باشد، هیچ پیامکی ارسال نمی‌شود.", },
      },
    }),
    // Stored sealed (v1.<iv>.<tag>.<ciphertext>). Validation runs on the sealed value, so the bound fits it and no pattern applies.
    apiKey: field.text({
      maxLength: smsSettingsBounds.apiKey.maxLength,
      nullable: true,
      trim: true,
      payload: {
        label: "کلید ارائه‌دهنده (کاوه‌نگار)",
        admin: {
          rtl: false,
          className: "ltr-field ltr-field--monospace",
          description: "کلید فقط با چهار نویسه آخر نمایش داده می‌شود؛ برای تغییر، کلید جدید را وارد کنید.",
        },
      },
    }),
    adminPhones: field.array({
      ...smsSettingsBounds.adminPhones,
      payload: {
        label: "شماره‌های مدیران",
        admin: { description: "پیامک‌های مدیریتی به این شماره‌ها ارسال می‌شوند؛ حداکثر ۱۰ شماره.", },
      },
      fields: { phone: iranianMobileField({ required: true, }), },
    }),
    dailyLimitPerPhone: field.number({
      defaultValue: smsSettingsDefaults.dailyLimitPerPhone,
      ...smsSettingsBounds.dailyLimitPerPhone,
      integer: true,
      payload: {
        label: "سقف روزانه پیامک برای هر شماره",
        admin: { description: "بیشترین تعداد پیامکی که در یک روز به یک شماره ارسال می‌شود.", },
      },
    }),
    events: field.group({
      payload: { label: "رویدادها", },
      fields: Object.fromEntries(SMS_TEMPLATE_KEYS.map((key) => [smsEventFieldName(key), eventGroup(key)])),
    }),
  },
});
