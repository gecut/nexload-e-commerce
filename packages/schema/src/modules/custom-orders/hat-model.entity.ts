import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney, canonicalSlug, ltrTextField } from "../fields/index";

const { slug, slugLock } = canonicalSlug({
  source: "title",
  overrides: { slug: { index: true, label: "لینک مدل", required: true, unique: true } },
});

export const hatModelEntity = defineEntity({
  name: "HatModel",
  fields: {
    title: field.text({
      payload: { label: "عنوان" },
      required: true,
      trim: true,
    }),
    slug,
    slugLock,
    description: field.textarea({
      nullable: true,
      payload: { label: "توضیحات" },
      trim: true,
    }),
    image: field.upload({
      payload: { label: "تصویر", maxDepth: 1 },
      relationTo: "media",
      required: true,
    }),
    consumptionCm: field.number({
      integer: true,
      minimum: 1,
      payload: { label: "مصرف پارچه (سانتی‌متر)" },
      required: true,
      safe: true,
    }),
    laborPrice: canonicalMoney("laborPrice", {
      overrides: { label: "اجرت دوخت (تومان)" },
    }),
    minimumOrderQuantity: field.number({
      integer: true,
      minimum: 1,
      payload: { label: "حداقل تیراژ سفارش" },
      required: true,
      safe: true,
    }),
    allowedFabrics: field.relationship({
      hasMany: true,
      payload: { label: "پارچه‌های مجاز", maxDepth: 1 },
      relationTo: "fabrics",
      required: true,
    }),
    allowedSizes: field.relationship({
      hasMany: true,
      payload: { label: "سایزهای مجاز", maxDepth: 1 },
      relationTo: "hat-sizes",
      required: true,
    }),
    placements: field.array({
      fields: {
        code: ltrTextField({
          description: "کد یکتای جایگاه به حروف لاتین؛ مثلاً front یا back",
          label: "کد جایگاه",
          maxLength: 64,
        }),
        title: field.text({
          payload: { label: "عنوان جایگاه" },
          required: true,
          trim: true,
        }),
        allowedMethods: field.relationship({
          hasMany: true,
          payload: {
            label: "روش‌های چاپ مجاز",
            maxDepth: 1,
            minRows: 1,
          },
          relationTo: "decoration-methods",
          required: true,
        }),
      },
      payload: { label: "جایگاه‌های چاپ و گلدوزی" },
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
