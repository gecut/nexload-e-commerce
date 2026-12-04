import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../semantic-fields";

// One source for the defaults: the entity applies them in the admin and the CMS reader falls back to them.
export const storeSettingsTaxDefaults = {
  enabled: false,
  rateBasisPoints: 1000,
  pricesIncludeTax: true,
} as const;

const trustCodeOptions = {
  maxLength: 64,
  nullable: true,
  pattern: /^[A-Za-z0-9]+$/u,
} as const;

export const storeSettingsEntity = defineEntity({
  name: "StoreSettings",
  fields: {
    storeName: field.text({ required: true, trim: true, }),
    supportPhone: field.text({ nullable: true, trim: true, }),
    supportEmail: field.text({ lowercase: true, nullable: true, trim: true, }),
    defaultSeoTitle: field.text({ maxLength: 70, nullable: true, }),
    defaultSeoDescription: field.textarea({ maxLength: 170, nullable: true, }),
    orderNumberPrefix: field.text({
      defaultValue: "NX",
      maxLength: 12,
      payload: {
        admin: { rtl: false, className: "ltr-field ltr-field--monospace", },
        label: "پیشوند شماره سفارش",
      },
      required: true,
      trim: true,
      uppercase: true,
    }),
    paymentTimeoutMinutes: field.number({
      defaultValue: 15,
      integer: true,
      maximum: 120,
      minimum: 5,
      payload: { label: "مهلت پرداخت (دقیقه)", },
    }),
    tax: field.group({
      payload: { label: "مالیات", },
      fields: {
        enabled: field.boolean({
          defaultValue: storeSettingsTaxDefaults.enabled,
          payload: {
            label: "مالیات بر ارزش افزوده فعال است",
            admin: { description: "اگر روشن باشد، مالیات بر ارزش افزوده در سفارش محاسبه و نمایش داده می‌شود.", },
          },
        }),
        rateBasisPoints: field.number({
          defaultValue: storeSettingsTaxDefaults.rateBasisPoints,
          integer: true,
          maximum: 10_000,
          minimum: 0,
          payload: {
            label: "نرخ مالیات (صدم درصد)",
            admin: { description: "نرخ مالیات بر ارزش افزوده بر پایه صدم درصد؛ مثلاً ۱۰۰۰ یعنی ۱۰ درصد.", },
          },
        }),
        pricesIncludeTax: field.boolean({
          defaultValue: storeSettingsTaxDefaults.pricesIncludeTax,
          payload: {
            label: "قیمت‌ها شامل مالیات است",
            admin: { description: "اگر روشن باشد، مالیات داخل قیمت کالا حساب شده و به مبلغ سفارش اضافه نمی‌شود.", },
          },
        }),
      },
    }),
    trust: field.group({
      payload: { label: "نمادهای اعتماد", },
      fields: {
        enamadId: ltrTextField({
          ...trustCodeOptions,
          description: "شناسه نماد اعتماد الکترونیکی (اینماد)؛ فقط حروف و ارقام لاتین.",
          label: "شناسه اینماد",
        }),
        enamadCode: ltrTextField({
          ...trustCodeOptions,
          description: "کد نماد اعتماد الکترونیکی (اینماد)؛ فقط حروف و ارقام لاتین.",
          label: "کد اینماد",
        }),
        samandehiId: ltrTextField({
          ...trustCodeOptions,
          description: "شناسه نماد ساماندهی؛ فقط حروف و ارقام لاتین.",
          label: "شناسه ساماندهی",
        }),
        samandehiCode: ltrTextField({
          ...trustCodeOptions,
          description: "کد نماد ساماندهی؛ فقط حروف و ارقام لاتین.",
          label: "کد ساماندهی",
        }),
      },
    }),
  },
});
