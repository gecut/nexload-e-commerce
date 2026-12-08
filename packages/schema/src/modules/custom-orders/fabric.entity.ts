import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney, ltrTextField } from "../fields/index";

export const fabricEntity = defineEntity({
  name: "Fabric",
  fields: {
    title: field.text({
      payload: { label: "عنوان" },
      required: true,
      trim: true,
    }),
    boltLengthCm: field.number({
      integer: true,
      minimum: 1,
      payload: { label: "طول طاقه (سانتی‌متر)" },
      required: true,
      safe: true,
    }),
    boltPrice: canonicalMoney("boltPrice", {
      overrides: { label: "قیمت طاقه (تومان)" },
    }),
    colors: field.array({
      fields: {
        code: ltrTextField({
          description: "کد یکتای رنگ به حروف لاتین؛ مثلاً black",
          label: "کد رنگ",
          maxLength: 64,
        }),
        title: field.text({
          payload: { label: "نام رنگ" },
          required: true,
          trim: true,
        }),
        hex: ltrTextField({
          description: "کد هگز رنگ؛ مثلاً #1A1A1A",
          label: "کد هگز",
          maxLength: 7,
          minLength: 7,
          pattern: /^#[0-9a-f]{6}$/i,
          patternMessage: "کد هگز باید به شکل #RRGGBB باشد.",
        }),
        available: field.boolean({
          defaultValue: true,
          payload: { label: "موجود" },
        }),
      },
      minRows: 1,
      payload: {
        label: "رنگ‌ها",
      },
      required: true,
    }),
    active: field.boolean({
      defaultValue: true,
      payload: { index: true, label: "فعال" },
    }),
    sortOrder: field.number({
      defaultValue: 0,
      integer: true,
      payload: { index: true, label: "ترتیب نمایش" },
    }),
  },
});
