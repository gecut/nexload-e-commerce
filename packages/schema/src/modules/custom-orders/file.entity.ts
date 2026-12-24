import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate, ltrTextField } from "../fields/index";

export const customOrderFileEntity = defineEntity({
  name: "CustomOrderFile",
  fields: {
    customOrder: field.relationship({
      payload: { index: true, label: "سفارش اختصاصی" },
      relationTo: "custom-orders",
      required: true,
    }),
    placementCode: ltrTextField({
      index: true,
      label: "کد جایگاه طرح",
      maxLength: 64,
      required: true,
    }),
    active: field.boolean({
      defaultValue: true,
      payload: { index: true, label: "فایل فعلی" },
    }),
    uploadedBy: field.group({
      fields: {
        type: field.select({
          labels: {
            customer: "مشتری",
            staff: "همکار",
          },
          payload: { label: "نقش فرستنده" },
          required: true,
          values: ["customer", "staff"] as const,
        }),
        // Not `id`: the Postgres adapter drops a field named `id` at any depth, so it would never be stored.
        actorId: ltrTextField({
          label: "کد داخلی فرستنده",
          required: true,
        }),
        name: field.text({
          payload: { label: "نام فرستنده" },
          required: true,
          trim: true,
        }),
      },
      payload: { label: "فرستنده فایل" },
      required: true,
    }),
    replacementReason: field.textarea({
      maxLength: 500,
      nullable: true,
      payload: { label: "دلیل تعویض" },
      trim: true,
    }),
    replacedAt: canonicalJalaliDate("replacedAt", {
      nullable: true,
      overrides: { admin: { readOnly: true }, label: "زمان تعویض" },
    }),
  },
});
