import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalMoney } from "../fields/index";

// The value lists and bounds the fields accept; the CMS reader builds its schema from the same constants.
export const returnReasons = [
  "defect",
  "wrong-item",
  "size",
  "change-of-mind"
] as const;

export const returnWindowStarts = [
  "delivered",
  "shipped"
] as const;

export const shippingPayers = [
  "shop",
  "customer"
] as const;

export const customerCancelStages = [
  "pending-payment",
  "paid"
] as const;

export const commercePolicyBounds = {
  returns: {
    windowDays: { minimum: 0, maximum: 60, },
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
} as const;

const bounds = commercePolicyBounds;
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
          ...bounds.returns.windowDays,
          integer: true,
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
          values: returnWindowStarts,
        }),
        conditionText: field.textarea({
          defaultValue: defaults.returns.conditionText,
          ...bounds.returns.conditionText,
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
          values: shippingPayers,
        }),
        changeOfMindShippingPaidBy: field.select({
          defaultValue: defaults.returns.changeOfMindShippingPaidBy,
          labels: { customer: "مشتری", shop: "فروشگاه", },
          payload: {
            label: "هزینه ارسال مرجوعی انصراف از خرید",
            admin: { description: "پرداخت‌کننده هزینه ارسال در مرجوعی به‌دلیل انصراف از خرید", },
          },
          values: shippingPayers,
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
          labels: { paid: "تا پس از پرداخت", "pending-payment": "تا پیش از پرداخت", },
          payload: {
            label: "مهلت لغو توسط مشتری",
            admin: { description: "مرحله‌ای از سفارش که مشتری تا آن می‌تواند سفارش را لغو کند.", },
          },
          values: customerCancelStages,
        }),
        reasonRequired: field.boolean({
          defaultValue: defaults.cancellation.reasonRequired,
          payload: {
            label: "ثبت دلیل لغو الزامی است",
            admin: { description: "اگر روشن باشد، مشتری برای لغو سفارش باید دلیل لغو را بنویسد.", },
          },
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
          ...bounds.inventory.lowStockThreshold,
          integer: true,
          payload: {
            label: "از چه تعدادی «رو به پایان» است؟",
            admin: {
              description:
                "مدلی که موجودی آن به این عدد یا کمتر برسد، در «شروع کار» دیده می‌شود. این عدد چیزی را در سایت عوض نمی‌کند.",
            },
          },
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
          ...bounds.cart.maxQuantityPerLine,
          integer: true,
          payload: { label: "حداکثر تعداد هر ردیف سبد", },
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
