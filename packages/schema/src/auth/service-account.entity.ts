import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { ltrTextField } from "../fields/semantic-fields";

export const serviceAccountEntity = defineEntity({
  name: "ServiceAccount",
  fields: {
    name: field.text({
      payload: { label: "نام سرویس", },
      required: true,
      trim: true,
    }),
    identifier: ltrTextField({
      index: true,
      label: "شناسه سرویس",
      required: true,
      unique: true,
    }),
    scopes: field.select({
      defaultValue: [],
      hasMany: true,
      labels: {
        "catalog:read": "خواندن کاتالوگ",
        "commerce:write": "عملیات فروش",
        "content:read": "خواندن محتوا",
        "health:diagnostics": "تشخیص سلامت",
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
