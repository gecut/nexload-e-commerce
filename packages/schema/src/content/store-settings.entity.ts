import { defineEntity, field } from "@nexload-sdk/payload-schema";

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
  },
});
