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
      label: "کد جایگاه",
      maxLength: 64,
      required: true,
    }),
    active: field.boolean({
      defaultValue: true,
      payload: { index: true, label: "فعال" },
    }),
    uploadedBy: field.group({
      fields: {
        type: field.select({
          labels: {
            customer: "مشتری",
            staff: "کارمند",
          },
          required: true,
          values: ["customer", "staff"] as const,
        }),
        // Not `id`: the Postgres adapter drops a field named `id` at any depth, so it would never be stored.
        actorId: ltrTextField({
          label: "شناسه بارگذار",
          required: true,
        }),
        name: field.text({
          payload: { label: "نام بارگذار" },
          required: true,
          trim: true,
        }),
      },
      payload: { label: "بارگذاری‌کننده" },
      required: true,
    }),
    replacementReason: field.textarea({
      maxLength: 500,
      nullable: true,
      payload: { label: "دلیل جایگزینی" },
      trim: true,
    }),
    replacedAt: canonicalJalaliDate("replacedAt", {
      nullable: true,
      overrides: { label: "زمان جایگزینی" },
    }),
  },
});
