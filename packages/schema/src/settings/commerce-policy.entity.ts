import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../semantic-fields";

const returnReasons = [
  "defect",
  "wrong-item",
  "size",
  "change-of-mind"
] as const;

// One source for the defaults: the entity applies them in the admin and the CMS reader falls back to them.
export const commercePolicyDefaults = {
  returns: {
    enabled: true,
    windowDays: 7,
    windowStartsAt: "delivered",
    conditionText: "کالا باید استفاده‌نشده و در بسته‌بندی اولیه باشد.",
    excludedCategories: [] as number[],
    excludeCustomMade: true,
    defectShippingPaidBy: "shop",
    changeOfMindShippingPaidBy: "customer",
    acceptedReasons: [...returnReasons],
  },
  cancellation: { customerCancelUntil: "paid", reasonRequired: true, },
  shipping: { freeShippingThreshold: null, },
  reviews: { buyersOnly: true, storeReviewsEnabled: false, approvalRequired: true, },
  inventory: { lowStockThreshold: 5, hideOutOfStock: false, },
  cart: { maxQuantityPerLine: 1000, cartLifetimeDays: 30, },
} as const satisfies {
  cancellation: { customerCancelUntil: "paid" | "pending-payment", reasonRequired: boolean }
  cart: { cartLifetimeDays: number, maxQuantityPerLine: number }
  inventory: { hideOutOfStock: boolean, lowStockThreshold: number }
  returns: {
    acceptedReasons: (typeof returnReasons)[number][]
    changeOfMindShippingPaidBy: "customer" | "shop"
    conditionText: string
    defectShippingPaidBy: "customer" | "shop"
    enabled: boolean
    excludeCustomMade: boolean
    excludedCategories: number[]
    windowDays: number
    windowStartsAt: "delivered" | "shipped"
  }
  reviews: { approvalRequired: boolean, buyersOnly: boolean, storeReviewsEnabled: boolean }
  shipping: { freeShippingThreshold: number | null }
};

const defaults = commercePolicyDefaults;

export const commercePolicyEntity = defineEntity({
  name: "CommercePolicy",
  fields: {
    returns: field.group({
      payload: { label: "مرجوعی", },
      fields: {
        enabled: field.boolean({
          defaultValue: defaults.returns.enabled,
          payload: {
            label: "مرجوعی فعال است",
            admin: { description: "اگر خاموش باشد، مشتری نمی‌تواند درخواست مرجوعی ثبت کند.", },
          },
        }),
        windowDays: field.number({
          defaultValue: defaults.returns.windowDays,
          integer: true,
          maximum: 60,
          minimum: 0,
          payload: {
            label: "مهلت مرجوعی (روز)",
            admin: { description: "تعداد روز مهلت مرجوعی از زمان تحویل یا ارسال", },
          },
        }),
        windowStartsAt: field.select({
          defaultValue: defaults.returns.windowStartsAt,
          labels: { delivered: "تحویل به مشتری", shipped: "ارسال سفارش", },
          payload: {
            label: "شروع مهلت مرجوعی",
            admin: { description: "مهلت مرجوعی از زمان تحویل سفارش یا از زمان ارسال آن شروع می‌شود.", },
          },
          values: [
            "delivered",
            "shipped"
          ] as const,
        }),
        conditionText: field.textarea({
          defaultValue: defaults.returns.conditionText,
          maxLength: 1000,
          payload: {
            label: "شرایط مرجوعی",
            admin: { description: "متنی که قبل از ثبت درخواست به مشتری نشان داده می‌شود؛ حداکثر ۱۰۰۰ نویسه.", },
          },
        }),
        excludedCategories: field.relationship({
          hasMany: true,
          payload: {
            label: "دسته‌های غیرقابل مرجوعی",
            admin: { description: "کالاهای این دسته‌ها مشمول مرجوعی نمی‌شوند.", },
          },
          relationTo: "categories",
        }),
        excludeCustomMade: field.boolean({
          defaultValue: defaults.returns.excludeCustomMade,
          payload: {
            label: "کالای سفارشی‌ساز غیرقابل مرجوعی است",
            admin: { description: "کالاهایی که بنا به سفارش مشتری ساخته می‌شوند مشمول مرجوعی نیستند.", },
          },
        }),
        defectShippingPaidBy: field.select({
          defaultValue: defaults.returns.defectShippingPaidBy,
          labels: { customer: "مشتری", shop: "فروشگاه", },
          payload: {
            label: "هزینه ارسال مرجوعی کالای معیوب",
            admin: { description: "پرداخت‌کننده هزینه ارسال در مرجوعی به‌دلیل عیب کالا", },
          },
          values: [
            "shop",
            "customer"
          ] as const,
        }),
        changeOfMindShippingPaidBy: field.select({
          defaultValue: defaults.returns.changeOfMindShippingPaidBy,
          labels: { customer: "مشتری", shop: "فروشگاه", },
          payload: {
            label: "هزینه ارسال مرجوعی انصراف از خرید",
            admin: { description: "پرداخت‌کننده هزینه ارسال در مرجوعی به‌دلیل انصراف از خرید", },
          },
          values: [
            "shop",
            "customer"
          ] as const,
        }),
        acceptedReasons: field.select({
          defaultValue: [...defaults.returns.acceptedReasons],
          hasMany: true,
          labels: {
            "change-of-mind": "انصراف از خرید",
            defect: "عیب کالا",
            size: "نامناسب بودن اندازه",
            "wrong-item": "ارسال کالای اشتباه",
          },
          payload: {
            label: "دلایل قابل قبول مرجوعی",
            admin: { description: "مشتری فقط می‌تواند یکی از دلایل انتخاب‌شده را برای مرجوعی ثبت کند.", },
          },
          values: returnReasons,
        }),
      },
    }),
    cancellation: field.group({
      payload: { label: "لغو سفارش", },
      fields: {
        customerCancelUntil: field.select({
          defaultValue: defaults.cancellation.customerCancelUntil,
          labels: { paid: "تا قبل از ارسال، پس از پرداخت", "pending-payment": "فقط تا قبل از پرداخت", },
          payload: {
            label: "مهلت لغو توسط مشتری",
            admin: { description: "مرحله‌ای از سفارش که مشتری تا آن می‌تواند سفارش را لغو کند.", },
          },
          values: [
            "pending-payment",
            "paid"
          ] as const,
        }),
        reasonRequired: field.boolean({
          defaultValue: defaults.cancellation.reasonRequired,
          payload: { label: "ثبت دلیل لغو الزامی است", },
        }),
      },
    }),
    shipping: field.group({
      payload: { label: "ارسال", },
      fields: {
        freeShippingThreshold: canonicalMoney("freeShippingThreshold", {
          nullable: true,
          overrides: {
            label: "حداقل خرید برای ارسال رایگان",
            admin: { description: "اگر خالی باشد، ارسال رایگان فعال نیست.", },
          },
        }),
      },
    }),
    reviews: field.group({
      payload: { label: "نظرات", },
      fields: {
        buyersOnly: field.boolean({
          defaultValue: defaults.reviews.buyersOnly,
          payload: { label: "فقط خریداران نظر بدهند", },
        }),
        storeReviewsEnabled: field.boolean({
          defaultValue: defaults.reviews.storeReviewsEnabled,
          payload: { label: "نظر درباره فروشگاه فعال است", },
        }),
        approvalRequired: field.boolean({
          defaultValue: defaults.reviews.approvalRequired,
          payload: { label: "نظرات پس از تأیید منتشر شوند", },
        }),
      },
    }),
    inventory: field.group({
      payload: { label: "موجودی", },
      fields: {
        lowStockThreshold: field.number({
          defaultValue: defaults.inventory.lowStockThreshold,
          integer: true,
          maximum: 100_000,
          minimum: 0,
          payload: { label: "آستانه کمبود موجودی", },
        }),
        hideOutOfStock: field.boolean({
          defaultValue: defaults.inventory.hideOutOfStock,
          payload: { label: "پنهان کردن کالاهای ناموجود", },
        }),
      },
    }),
    cart: field.group({
      payload: { label: "سبد خرید", },
      fields: {
        maxQuantityPerLine: field.number({
          defaultValue: defaults.cart.maxQuantityPerLine,
          integer: true,
          maximum: 10_000,
          minimum: 1,
          payload: { label: "حداکثر تعداد هر ردیف سبد", },
        }),
        cartLifetimeDays: field.number({
          defaultValue: defaults.cart.cartLifetimeDays,
          integer: true,
          maximum: 365,
          minimum: 1,
          payload: { label: "ماندگاری سبد خرید (روز)", },
        }),
      },
    }),
  },
});
