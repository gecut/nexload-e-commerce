import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../fields/index";

export const variantPricingTierFields = {
  minimumQuantity: field.number({
    integer: true,
    minimum: 1,
    payload: { label: "از چند عدد به بالا", },
    required: true,
    safe: true,
  }),
  discountBasisPoints: field.number({
    integer: true,
    maximum: 10_000,
    minimum: 1,
    payload: { admin: { description: "مثلاً ۱۵ یعنی ۱۵ درصد.", }, label: "درصد تخفیف", },
    required: true,
    safe: true,
  }),
} as const;

export const productVariantEntity = defineEntity({
  name: "ProductVariant",
  fields: {
    product: field.relationship({
      payload: { index: true, label: "محصول", },
      relationTo: "products",
      required: true,
    }),
    sku: field.text({
      payload: {
        admin: { description: "کدی که این مدل را در انبار با آن می‌شناسید. کد هر مدل باید با بقیه فرق داشته باشد.", },
        index: true,
        label: "کد انبار",
        unique: true,
      },
      required: true,
      trim: true,
    }),
    title: field.text({
      payload: { admin: { description: "مثلاً «مشکی، سایز بزرگ».", }, label: "نام مدل", },
      required: true,
      trim: true,
    }),
    price: canonicalMoney("price", {
      overrides: {
        admin: { description: "قیمتی که مشتری برای یک عدد می‌پردازد.", },
        label: "قیمت فروش",
      },
    }),
    compareAtPrice: canonicalMoney("compareAtPrice", {
      nullable: true,
      overrides: {
        admin: { description: "فقط اگر تخفیف دارد پر کنید. باید از قیمت فروش بیشتر باشد.", },
        label: "قیمت قبل از تخفیف",
      },
    }),
    stockQuantity: field.number({
      defaultValue: 0,
      integer: true,
      minimum: 0,
      payload: {
        admin: { description: "تعدادی که الان می‌توانید بفروشید. با عدد صفر، این مدل ناموجود می‌شود. عدد را با رقم انگلیسی وارد کنید.", },
        index: true,
        label: "موجودی",
      },
      safe: true,
    }),
    active: field.boolean({
      defaultValue: true,
      payload: {
        admin: { description: "اگر خاموش باشد، مشتری این مدل را نمی‌بیند.", },
        index: true,
        label: "فعال",
      },
    }),
    pricingTiers: field.array({
      fields: variantPricingTierFields,
      payload: {
        admin: { description: "از کمترین تعداد شروع کنید؛ مثلاً از ۱۰ عدد ۵ درصد و از ۵۰ عدد ۱۰ درصد.", },
        label: "تخفیف خرید تعدادی",
        labels: { plural: "پله‌های تخفیف", singular: "پله تخفیف", },
      },
    }),
  },
});

export const productVariantMutationSchema = productVariantEntity.schema(({ pick, }) => pick(
  [
    "product",
    "sku",
    "title",
    "price",
    "compareAtPrice",
    "stockQuantity",
    "active",
    "pricingTiers"
  ], {
    optional: [
      "active",
      "compareAtPrice",
      "stockQuantity",
      "pricingTiers"
    ],
  }
));
