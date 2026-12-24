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
      payload: { label: "نام مدل کلاه" },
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
      payload: {
        admin: { description: "مشتری این تصویر را هنگام انتخاب مدل می‌بیند." },
        label: "تصویر",
        maxDepth: 1,
      },
      relationTo: "media",
      required: true,
    }),
    consumptionCm: field.number({
      integer: true,
      minimum: 1,
      payload: { label: "پارچه لازم برای هر کلاه (سانتی‌متر)" },
      required: true,
      safe: true,
    }),
    laborPrice: canonicalMoney("laborPrice", {
      overrides: { label: "اجرت دوخت هر کلاه" },
    }),
    minimumOrderQuantity: field.number({
      integer: true,
      minimum: 1,
      payload: { label: "حداقل تعداد سفارش" },
      required: true,
      safe: true,
    }),
    allowedFabrics: field.relationship({
      hasMany: true,
      payload: { label: "پارچه‌های قابل انتخاب", maxDepth: 1 },
      relationTo: "fabrics",
      required: true,
    }),
    allowedSizes: field.relationship({
      hasMany: true,
      payload: { label: "سایزهای قابل انتخاب", maxDepth: 1 },
      relationTo: "hat-sizes",
      required: true,
    }),
    placements: field.array({
      fields: {
        code: ltrTextField({
          description: "یک نام کوتاه انگلیسی و غیرتکراری؛ مثلاً front.",
          label: "کد جایگاه",
          maxLength: 64,
        }),
        title: field.text({
          payload: {
            admin: { description: "مثلاً «جلوی کلاه»." },
            label: "نام جایگاه",
          },
          required: true,
          trim: true,
        }),
        allowedMethods: field.relationship({
          hasMany: true,
          payload: {
            label: "روش‌های قابل انتخاب",
            maxDepth: 1,
            minRows: 1,
          },
          relationTo: "decoration-methods",
          required: true,
        }),
      },
      payload: {
        admin: { description: "جاهایی از کلاه که می‌شود روی آن‌ها چاپ یا گلدوزی کرد." },
        label: "جایگاه‌های طرح",
        labels: { plural: "جایگاه‌های طرح", singular: "جایگاه طرح" },
      },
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
