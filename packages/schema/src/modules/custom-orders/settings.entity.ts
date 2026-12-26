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
    payload: { label: "از چند عدد به بالا" },
    required: true,
    safe: true,
  }),
  discountBasisPoints: field.number({
    integer: true,
    maximum: 10_000,
    minimum: 1,
    payload: { admin: { description: "مثلاً ۱۵ یعنی ۱۵ درصد." }, label: "درصد تخفیف" },
    required: true,
    safe: true,
  }),
} as const;

export const customOrderSettingsEntity = defineEntity({
  name: "CustomOrderSettings",
  fields: {
    quantityTiers: field.array({
      fields: customOrderQuantityTierFields,
      payload: {
        admin: { description: "از کمترین تعداد شروع کنید." },
        label: "تخفیف خرید تعدادی",
        labels: { plural: "پله‌های تخفیف", singular: "پله تخفیف" },
      },
    }),
    fullBoltDiscountBasisPoints: field.number({
      defaultValue: customOrderSettingsDefaults.fullBoltDiscountBasisPoints,
      ...customOrderSettingsBounds.fullBoltDiscountBasisPoints,
      integer: true,
      payload: {
        admin: {
          description: "اگر سفارش یک طاقه کامل را پر کند، مشتری این تخفیف را می‌گیرد. مثلاً ۵ یعنی ۵ درصد.",
        },
        label: "درصد تخفیف طاقه کامل",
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
          description: "مشتری اول این درصد از مبلغ سفارش را می‌پردازد. مثلاً ۳۰ یعنی ۳۰ درصد.",
        },
        label: "درصد بیعانه",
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
        ai: "فایل Illustrator (AI)",
        eps: "فایل EPS",
        jpeg: "تصویر JPEG",
        pdf: "فایل PDF",
        png: "تصویر PNG",
        svg: "فایل SVG",
      },
      payload: { label: "نوع فایل‌های قابل قبول" },
      required: true,
      values: customOrderFileExtensions,
    }),
    maxFileSizeMb: field.number({
      defaultValue: customOrderSettingsDefaults.maxFileSizeMb,
      ...customOrderSettingsBounds.maxFileSizeMb,
      integer: true,
      payload: { label: "حداکثر حجم هر فایل (مگابایت)" },
      required: true,
      safe: true,
    }),
  },
});
