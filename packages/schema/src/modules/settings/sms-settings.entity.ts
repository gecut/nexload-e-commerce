import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { iranianMobileField } from "../fields/index";
import { SMS_TEMPLATE_KEYS, type SmsTemplateKey, smsTemplateLabels } from "../notifications/index";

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
      payload: { label: "ارسال فعال است", },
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
          payload: { admin: { readOnly: true, }, label: "زمان آخرین دریافت", },
        }),
      },
    }),
    events: field.group({
      payload: { label: "رویدادها", },
      fields: Object.fromEntries(SMS_TEMPLATE_KEYS.map((key) => [smsEventFieldName(key), eventGroup(key)])),
    }),
  },
});
