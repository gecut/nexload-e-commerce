import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { iranianMobileField } from "../fields/index";
import { type SmsTemplateKey, smsTemplateLabels, SWITCHABLE_SMS_TEMPLATE_KEYS } from "../notifications/index";

export const smsSettingsBounds = {
  adminPhones: { maxRows: 10, },
  dailyLimitPerPhone: { minimum: 1, maximum: 100, },
} as const;

export const smsSettingsDefaults = {
  enabled: false,
  dailyLimitPerPhone: 10,
} as const;

/** The `events` sub-group name of a template key: the key in camelCase. */
export function smsEventFieldName(key: SmsTemplateKey): string {
  return key.replace(/-([a-z])/gu, (_, letter: string) => letter.toUpperCase());
}

const eventGroup = (key: SmsTemplateKey) => field.group({
  payload: { label: smsTemplateLabels[key], },
  fields: {
    enabled: field.boolean({
      defaultValue: false,
      payload: { label: "این پیامک فرستاده شود", },
    }),
  },
});

export const smsSettingsEntity = defineEntity({
  name: "SmsSettings",
  fields: {
    enabled: field.boolean({
      defaultValue: smsSettingsDefaults.enabled,
      payload: {
        label: "پیامک‌ها فرستاده شوند",
        admin: {
          description:
            "اگر خاموش باشد، پیامک‌های سفارش و هشدارها فرستاده نمی‌شود. کد ورود و خبر تغییر حساب همچنان فرستاده می‌شود.",
        },
      },
    }),
    adminPhones: field.array({
      ...smsSettingsBounds.adminPhones,
      payload: {
        label: "شماره‌های مدیران",
        labels: { plural: "شماره‌های مدیران", singular: "شماره مدیر", },
        admin: { description: "هشدارهای فروشگاه به این شماره‌ها می‌رسد؛ حداکثر ۱۰ شماره.", },
      },
      fields: {
        phone: iranianMobileField({
          description: "با ۰۹ بنویسید. بعد از ذخیره با \u200E+98 نمایش داده می‌شود.",
          label: "شماره موبایل",
          required: true,
        }),
      },
    }),
    dailyLimitPerPhone: field.number({
      defaultValue: smsSettingsDefaults.dailyLimitPerPhone,
      ...smsSettingsBounds.dailyLimitPerPhone,
      integer: true,
      payload: {
        label: "حداکثر پیامک روزانه برای هر شماره",
        admin: {
          description: "کد ورود هم حساب می‌شود. شماره‌ای که در ۲۴ ساعت به این تعداد برسد، کد ورود هم نمی‌گیرد.",
        },
      },
    }),
    // Written by the API service through `sms.recordCredit`; the admin only reads it.
    credit: field.group({
      payload: { label: "اعتبار پیامک", },
      fields: {
        value: field.number({
          nullable: true,
          payload: { admin: { readOnly: true, }, label: "اعتبار باقی‌مانده", },
        }),
        readAt: field.date({
          nullable: true,
          payload: { admin: { readOnly: true, }, label: "زمان آخرین بررسی اعتبار", },
        }),
      },
    }),
    events: field.group({
      payload: { label: "کدام پیامک‌ها فرستاده شود؟", },
      fields: Object.fromEntries(SWITCHABLE_SMS_TEMPLATE_KEYS.map((key) => [smsEventFieldName(key), eventGroup(key)])),
    }),
  },
});
