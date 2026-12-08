import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const customOrderFileExtensions = [
  "png",
  "jpeg",
  "pdf",
  "ai",
  "svg",
  "eps",
] as const;

export const customOrderSettingsDefaults = {
  allowedFileExtensions: [...customOrderFileExtensions],
  depositRateBasisPoints: 3_000,
  depositTimeoutHours: 24,
  fullBoltDiscountBasisPoints: 0,
  maxFileSizeMb: 20,
} as const;

export const customOrderSettingsBounds = {
  depositRateBasisPoints: { maximum: 10_000, minimum: 1 },
  depositTimeoutHours: { maximum: 168, minimum: 1 },
  fullBoltDiscountBasisPoints: { maximum: 10_000, minimum: 0 },
  maxFileSizeMb: { maximum: 20, minimum: 1 },
} as const;

export const customOrderQuantityTierFields = {
  minimumQuantity: field.number({
    integer: true,
    minimum: 1,
    payload: { label: "حداقل تعداد" },
    required: true,
    safe: true,
  }),
  discountBasisPoints: field.number({
    integer: true,
    maximum: 10_000,
    minimum: 1,
    payload: {
      admin: {
        components: {
          Field: { path: "@/admin/percentage-discount-field.comp#PercentageDiscountField" },
        },
      },
      label: "درصد تخفیف",
    },
    required: true,
    safe: true,
  }),
} as const;

export const customOrderSettingsEntity = defineEntity({
  name: "CustomOrderSettings",
  fields: {
    quantityTiers: field.array({
      fields: customOrderQuantityTierFields,
      payload: { label: "پله‌های تخفیف تعدادی" },
    }),
    fullBoltDiscountBasisPoints: field.number({
      defaultValue: customOrderSettingsDefaults.fullBoltDiscountBasisPoints,
      ...customOrderSettingsBounds.fullBoltDiscountBasisPoints,
      integer: true,
      payload: {
        admin: {
          description: "تخفیف تکمیل طاقه بر پایه صدم درصد؛ مثلاً ۵۰۰ یعنی ۵ درصد.",
        },
        label: "تخفیف طاقه کامل (صدم درصد)",
      },
      required: true,
      safe: true,
    }),
    depositRateBasisPoints: field.number({
      defaultValue: customOrderSettingsDefaults.depositRateBasisPoints,
      ...customOrderSettingsBounds.depositRateBasisPoints,
      integer: true,
      payload: {
        admin: {
          description: "نرخ بیعانه بر پایه صدم درصد؛ مثلاً ۳۰۰۰ یعنی ۳۰ درصد.",
        },
        label: "نرخ بیعانه (صدم درصد)",
      },
      required: true,
      safe: true,
    }),
    depositTimeoutHours: field.number({
      defaultValue: customOrderSettingsDefaults.depositTimeoutHours,
      ...customOrderSettingsBounds.depositTimeoutHours,
      integer: true,
      payload: { label: "مهلت پرداخت بیعانه (ساعت)" },
      required: true,
      safe: true,
    }),
    allowedFileExtensions: field.select({
      defaultValue: [...customOrderSettingsDefaults.allowedFileExtensions],
      hasMany: true,
      labels: {
        ai: "AI",
        eps: "EPS",
        jpeg: "JPEG",
        pdf: "PDF",
        png: "PNG",
        svg: "SVG",
      },
      payload: { label: "پسوندهای مجاز فایل" },
      required: true,
      values: customOrderFileExtensions,
    }),
    maxFileSizeMb: field.number({
      defaultValue: customOrderSettingsDefaults.maxFileSizeMb,
      ...customOrderSettingsBounds.maxFileSizeMb,
      integer: true,
      payload: { label: "حداکثر حجم فایل (مگابایت)" },
      required: true,
      safe: true,
    }),
  },
});
