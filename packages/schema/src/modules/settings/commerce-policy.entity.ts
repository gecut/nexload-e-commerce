import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../fields/index";
import { returnReasonLabels, returnReasons } from "../returns/index";

// The value lists and bounds the fields accept; the CMS reader builds its schema from the same constants.
export const returnWindowStarts = [
  "delivered",
  "shipped"
] as const;

export const customerCancelStages = [
  "pending-payment",
  "paid"
] as const;

export const commercePolicyBounds = {
  returns: {
    windowDays: { minimum: 1, maximum: 60, },
    conditionText: { maxLength: 1000, },
  },
  inventory: { lowStockThreshold: { minimum: 0, maximum: 100_000, }, },
  cart: {
    maxQuantityPerLine: { minimum: 1, maximum: 10_000, },
    cartLifetimeDays: { minimum: 1, maximum: 365, },
  },
} as const;

// One source for the defaults: the entity applies them in the admin and the CMS reader falls back to them.
export const commercePolicyDefaults = {
  returns: {
    enabled: true,
    windowDays: 7,
    windowStartsAt: "delivered",
    conditionText: "کالا باید استفاده‌نشده و در بسته‌بندی اولیه باشد.",
    excludedCategories: [] as number[],
    acceptedReasons: [...returnReasons],
  },
  cancellation: { customerCancelUntil: "paid", reasonRequired: true, },
  shipping: { freeShippingThreshold: null, },
  reviews: { buyersOnly: true, storeReviewsEnabled: false, approvalRequired: true, },
  inventory: { lowStockThreshold: 5, },
  cart: { maxQuantityPerLine: 1000, cartLifetimeDays: 30, },
} as const;

const bounds = commercePolicyBounds;
const defaults = commercePolicyDefaults;

export const commercePolicyEntity = defineEntity({
  name: "CommercePolicy",
  fields: {
    returns: field.group({
      payload: { label: "بازگرداندن کالا", },
      fields: {
        enabled: field.boolean({
          defaultValue: defaults.returns.enabled,
          payload: {
            label: "مشتری بتواند درخواست بازگرداندن کالا بدهد",
            admin: { description: "اگر خاموش باشد، مشتری فرم درخواست را نمی‌بیند. درخواست‌های قبلی می‌مانند.", },
          },
        }),
        windowDays: field.number({
          defaultValue: defaults.returns.windowDays,
          ...bounds.returns.windowDays,
          integer: true,
          payload: {
            label: "مهلت درخواست (روز)",
            admin: { description: "از ۱ تا ۶۰ روز. مشتری تا پایان روز آخر فرصت دارد. اگر خالی بماند، ۷ روز است.", },
          },
        }),
        windowStartsAt: field.select({
          defaultValue: defaults.returns.windowStartsAt,
          labels: { delivered: "تحویل به مشتری", shipped: "ارسال سفارش", },
          payload: { label: "مهلت از چه زمانی شروع شود؟", },
          values: returnWindowStarts,
        }),
        acceptedReasons: field.select({
          defaultValue: [...defaults.returns.acceptedReasons],
          hasMany: true,
          labels: returnReasonLabels,
          payload: {
            label: "دلیل‌های قابل قبول",
            admin: { description: "مشتری فقط یکی از همین دلیل‌ها را انتخاب می‌کند. اگر خالی بماند، مشتری نمی‌تواند درخواست بدهد.", },
          },
          values: returnReasons,
        }),
        excludedCategories: field.relationship({
          hasMany: true,
          payload: {
            label: "دسته‌بندی‌هایی که پس گرفته نمی‌شوند",
            admin: { description: "محصولات زیردسته‌ها هم پس گرفته نمی‌شوند.", },
          },
          relationTo: "categories",
        }),
        conditionText: field.textarea({
          defaultValue: defaults.returns.conditionText,
          ...bounds.returns.conditionText,
          payload: {
            label: "شرایط بازگرداندن کالا",
            admin: {
              description:
                "مشتری این متن را قبل از فرم می‌خواند. بنویسید هزینه پست با چه کسی است. حداکثر ۱۰۰۰ حرف.",
            },
          },
        }),
      },
    }),
    cancellation: field.group({
      payload: { label: "لغو سفارش", },
      fields: {
        customerCancelUntil: field.select({
          defaultValue: defaults.cancellation.customerCancelUntil,
          labels: { paid: "تا قبل از شروع آماده‌سازی", "pending-payment": "فقط قبل از پرداخت", },
          payload: { label: "مشتری تا کی می‌تواند لغو کند؟", },
          values: customerCancelStages,
        }),
        reasonRequired: field.boolean({
          defaultValue: defaults.cancellation.reasonRequired,
          payload: { label: "مشتری باید دلیل لغو را بنویسد", },
        }),
      },
    }),
    shipping: field.group({
      payload: { label: "ارسال", },
      fields: {
        freeShippingThreshold: canonicalMoney("freeShippingThreshold", {
          nullable: true,
          overrides: {
            label: "ارسال رایگان برای خرید از",
            admin: {
              description:
                "فقط برای روش‌های ارسالی که مبلغ جداگانه ندارند. خالی یعنی این روش‌ها ارسال رایگان ندارند.",
            },
          },
        }),
      },
    }),
    reviews: field.group({
      payload: { label: "نظرها", },
      fields: {
        buyersOnly: field.boolean({
          defaultValue: defaults.reviews.buyersOnly,
          payload: { label: "فقط خریداران نظر بنویسند", },
        }),
        storeReviewsEnabled: field.boolean({
          defaultValue: defaults.reviews.storeReviewsEnabled,
          payload: { label: "نظر درباره فروشگاه فعال است", },
        }),
        approvalRequired: field.boolean({
          defaultValue: defaults.reviews.approvalRequired,
          payload: { label: "نظرها بعد از تأیید شما نمایش داده شوند", },
        }),
      },
    }),
    inventory: field.group({
      payload: { label: "موجودی", },
      fields: {
        lowStockThreshold: field.number({
          defaultValue: defaults.inventory.lowStockThreshold,
          ...bounds.inventory.lowStockThreshold,
          integer: true,
          payload: {
            label: "از چه تعدادی «رو به پایان» است؟",
            admin: {
              description:
                "مدلی که موجودی آن به این عدد یا کمتر برسد، در «شروع کار» دیده می‌شود. اگر پیامک آن در «تنظیمات پیامک» روشن باشد، برای مدیر هم پیامک می‌رود. این عدد چیزی را در سایت عوض نمی‌کند.",
            },
          },
        }),
      },
    }),
    cart: field.group({
      payload: { label: "سبد خرید", },
      fields: {
        maxQuantityPerLine: field.number({
          defaultValue: defaults.cart.maxQuantityPerLine,
          ...bounds.cart.maxQuantityPerLine,
          integer: true,
          payload: { label: "حداکثر تعداد از هر کالا در سبد", },
        }),
        cartLifetimeDays: field.number({
          defaultValue: defaults.cart.cartLifetimeDays,
          ...bounds.cart.cartLifetimeDays,
          integer: true,
          payload: { label: "ماندگاری سبد خرید (روز)", },
        }),
      },
    }),
  },
});
