import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate, canonicalMoney } from "../fields/index";

export const discountScopeSchema = z.enum([
  "all",
  "products",
  "categories"
]);

export type DiscountScope = z.infer<typeof discountScopeSchema>;

/** The CMS asks for these values, but their columns allow none. The class gives them the star of a required field. */
const neededField = { className: "field-needed", };

export const discountEntity = defineEntity({
  name: "Discount",
  fields: {
    code: field.text({
      lowercase: true,
      payload: {
        admin: { description: "مشتری همین کد را هنگام خرید وارد می‌کند.", },
        index: true,
        label: "کد تخفیف",
        unique: true,
      },
      required: true,
      trim: true,
    }),
    kind: field.select({
      labels: {
        fixed: "مبلغ ثابت",
        percentage: "درصدی",
      },
      payload: { admin: neededField, label: "نوع تخفیف", },
      values: [
        "fixed",
        "percentage"
      ] as const,
    }),
    fixedAmount: canonicalMoney(
      "fixedAmount", { nullable: true, overrides: { admin: neededField, label: "مبلغ تخفیف", }, }
    ),
    basisPoints: field.number({
      integer: true,
      maximum: 10_000,
      minimum: 1,
      nullable: true,
      payload: { admin: { ...neededField, description: "مثلاً ۱۵ یعنی ۱۵ درصد.", }, label: "درصد تخفیف", },
    }),
    minSubtotal: canonicalMoney("minSubtotal", {
      overrides: {
        admin: { description: "جمع کالاهای مشمول این کد باید حداقل این مبلغ باشد. بدون حداقل، صفر وارد کنید.", },
        label: "حداقل مبلغ خرید",
      },
    }),
    maxDiscount: canonicalMoney("maxDiscount", {
      nullable: true,
      overrides: {
        admin: { description: "خالی یعنی بدون سقف.", },
        label: "سقف مبلغ تخفیف",
      },
    }),
    // The CMS stores the first and the last moment of the chosen days in Tehran.
    startsAt: canonicalJalaliDate("startsAt", {
      overrides: {
        admin: { description: "کد از ابتدای این روز کار می‌کند.", },
        index: true,
        label: "شروع اعتبار",
        required: true,
      },
    }),
    endsAt: canonicalJalaliDate("endsAt", {
      overrides: {
        admin: { description: "کد تا پایان این روز کار می‌کند.", },
        index: true,
        label: "پایان اعتبار",
        required: true,
      },
    }),
    usageLimit: field.number({
      integer: true,
      minimum: 1,
      nullable: true,
      payload: { admin: { description: "خالی یعنی بدون محدودیت.", }, label: "حداکثر دفعات استفاده", },
    }),
    perCustomerLimit: field.number({
      integer: true,
      minimum: 1,
      nullable: true,
      payload: { admin: { description: "خالی یعنی بدون محدودیت.", }, label: "حداکثر دفعات برای هر مشتری", },
    }),
    scope: field.select({
      defaultValue: "all",
      labels: {
        all: "همه کالاها",
        categories: "فقط بعضی دسته‌بندی‌ها",
        products: "فقط بعضی محصولات",
      },
      payload: {
        admin: { description: "اگر فقط بعضی کالاها را می‌خواهید، اول کد را خاموش ذخیره کنید. بعد کالاها را اضافه و کد را روشن کنید.", },
        index: true,
        label: "کد برای کدام کالاها کار کند؟",
      },
      required: true,
      values: discountScopeSchema.options,
    }),
    active: field.boolean({
      defaultValue: false,
      payload: {
        admin: { description: "کد تازه خاموش است. اگر فقط برای بعضی کالاهاست، اول ذخیره کنید، کالاها را اضافه کنید و بعد روشن کنید.", },
        index: true,
        label: "فعال",
      },
    }),
  },
});

export const discountPreviewSchema = discountEntity.schema(({ fields, }) => z
  .object({
    basisPoints: fields.basisPoints,
    code: fields.code,
    fixedAmount: fields.fixedAmount,
    kind: fields.kind,
  })
  .superRefine((
    value, context
  ) => {
    if (value.kind === "fixed" && (!value.fixedAmount || value.fixedAmount <= 0)) {
      context.addIssue({ code: "custom", message: "fixedAmount must be positive", });
    }
    if (value.kind === "percentage" && (!value.basisPoints || value.basisPoints <= 0)) {
      context.addIssue({ code: "custom", message: "basisPoints must be positive", });
    }
  }));

export const normalizedDiscountCodeSchema = z.string().trim()
  .toLowerCase()
  .min(1);
