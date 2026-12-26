import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../fields/index";

export const serviceAccountEntity = defineEntity({
  name: "ServiceAccount",
  fields: {
    name: field.text({
      payload: { label: "نام حساب", },
      required: true,
      trim: true,
    }),
    identifier: ltrTextField({
      index: true,
      label: "کد داخلی حساب",
      required: true,
      unique: true,
    }),
    scopes: field.select({
      defaultValue: [],
      hasMany: true,
      labels: {
        "catalog:read": "دیدن محصولات",
        "commerce:write": "ثبت سفارش و خرید",
        "content:read": "دیدن محتوای سایت",
        "health:diagnostics": "بررسی وضعیت سایت",
        "payments:verify": "تأیید پرداخت",
      },
      payload: { label: "دسترسی‌ها", },
      values: [
        "catalog:read",
        "commerce:write",
        "content:read",
        "health:diagnostics",
        "payments:verify"
      ] as const,
    }),
    active: field.boolean({
      defaultValue: true,
      payload: { index: true, label: "فعال", },
    }),
  },
});
