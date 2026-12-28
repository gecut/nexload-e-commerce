import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate, canonicalMoney } from "../fields/index";

const serverOnly = () => false;

/**
 * The storefront may name a sale only when it runs or is about to start, so an anonymous read gets none of these fields.
 * A public operation reads the variant with `overrideAccess: true` and hands on what `activeSale` allows.
 */
const signedInOnly = ({ req, }: { req: { user?: unknown } }) => Boolean(req.user);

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
    salePrice: canonicalMoney("salePrice", {
      nullable: true,
      overrides: {
        access: { read: signedInOnly, },
        admin: { description: "کمتر از قیمت فروش. شروع و پایان حراج را هم پر کنید. بدون حراج، هر سه را خالی بگذارید.", },
        label: "قیمت حراج",
      },
    }),
    saleFrom: canonicalJalaliDate("saleFrom", {
      calendarYearsAhead: 1,
      nullable: true,
      overrides: {
        access: { read: signedInOnly, },
        admin: { description: "قیمت سایت در همین ساعت خودکار عوض می‌شود. تاریخ و ساعت را با هم بنویسید؛ مثلاً ۱۴۰۵/۱۰/۰۷ ۱۰:۰۰.", },
        label: "شروع حراج",
      },
      pickerAppearance: "dayAndTime",
    }),
    saleUntil: canonicalJalaliDate("saleUntil", {
      calendarYearsAhead: 1,
      nullable: true,
      overrides: {
        access: { read: signedInOnly, },
        admin: { description: "از این ساعت، قیمت فروش برمی‌گردد. تاریخ و ساعت را با هم بنویسید؛ مثلاً ۱۴۰۵/۱۰/۱۴ ۱۰:۰۰.", },
        index: true,
        label: "پایان حراج",
      },
      pickerAppearance: "dayAndTime",
    }),
    // What the job of the sale windows saw last. No price is read from it.
    saleLive: field.boolean({
      defaultValue: false,
      payload: {
        access: { create: serverOnly, update: serverOnly, },
        admin: { hidden: true, },
        index: true,
        label: "حراج در حال اجرا",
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
    "salePrice",
    "saleFrom",
    "saleUntil",
    "stockQuantity",
    "active",
    "pricingTiers"
  ], {
    optional: [
      "active",
      "salePrice",
      "saleFrom",
      "saleUntil",
      "stockQuantity",
      "pricingTiers"
    ],
  }
));
