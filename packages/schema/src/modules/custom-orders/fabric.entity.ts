import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney, ltrTextField } from "../fields/index";

export const fabricEntity = defineEntity({
  name: "Fabric",
  fields: {
    title: field.text({
      payload: { label: "نام پارچه" },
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
      overrides: { label: "قیمت هر طاقه" },
    }),
    colors: field.array({
      fields: {
        code: ltrTextField({
          description: "یک نام کوتاه انگلیسی و غیرتکراری؛ مثلاً black.",
          label: "کد رنگ",
          maxLength: 64,
        }),
        title: field.text({
          payload: { label: "نام رنگ" },
          required: true,
          trim: true,
        }),
        hex: ltrTextField({
          description: "رنگی که مشتری در سایت می‌بیند؛ مثلاً ‎#1A1A1A برای مشکی.",
          label: "کد نمایش رنگ",
          pattern: /^#[0-9a-f]{6}$/i,
          patternMessage: "کد نمایش رنگ یک # و شش حرف یا عدد انگلیسی دارد؛ مثلاً ‎#1A1A1A.",
        }),
        available: field.boolean({
          defaultValue: true,
          payload: {
            admin: { description: "اگر خاموش باشد، مشتری نمی‌تواند این رنگ را انتخاب کند." },
            label: "موجود",
          },
        }),
      },
      minRows: 1,
      payload: {
        label: "رنگ‌ها",
        labels: { plural: "رنگ‌ها", singular: "رنگ" },
      },
      required: true,
    }),
    active: field.boolean({
      defaultValue: true,
      payload: {
        admin: { description: "اگر خاموش باشد، مشتری آن را نمی‌بیند." },
        index: true,
        label: "فعال",
      },
    }),
    sortOrder: field.number({
      defaultValue: 0,
      integer: true,
      payload: {
        admin: { description: "عدد کوچک‌تر، زودتر دیده می‌شود." },
        index: true,
        label: "ترتیب نمایش",
      },
    }),
  },
});
