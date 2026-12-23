import type { CollectionConfig, Field, GlobalConfig } from "payload";

import {
  adminCollectionLabels,
  adminFieldDescriptionOverrides,
  adminFieldLabelOverrides,
  adminRowLabelOverrides,
  adminRowLabels,
} from "./_admin-entity-labels.constants";
import { adminFieldLabels } from "./_admin-field-labels.constants";
import { adminOptionLabels } from "./_admin-option-labels.constants";
import { mapFields } from "./_map-fields.util";

const entityDescriptions: Record<string, string> = {
  "article-categories": "دسته‌بندی مقاله‌ها برای مرتب‌سازی و فیلتر محتوای منتشرشده.",
  articles: "مقاله‌های مستقل فروشگاه با گردش‌کار پیش‌نویس، زمان‌بندی و انتشار.",
  "auth-challenges": "سوابق یک‌بارمصرف احراز هویت مشتریان؛ این اطلاعات به‌صورت سیستمی مدیریت می‌شود.",
  "cart-items": "اقلام داخلی سبدهای خرید؛ تغییر مستقیم این داده‌ها توصیه نمی‌شود.",
  "customers": "پروفایل و وضعیت مشتریان فروشگاه؛ شماره همراه شناسه یکتای هر مشتری است.",
  "discount-categories": "دسته‌های هدف هر تخفیف محدود به دسته‌بندی.",
  "discount-products": "محصول‌های هدف هر تخفیف محدود به محصول.",
  "discount-redemptions": "سوابق مصرف کدهای تخفیف برای کنترل محدودیت‌ها و گزارش‌گیری.",
  notifications: "اعلان‌های داخل حساب مشتریان و وضعیت خوانده‌شدن آن‌ها.",
  "order-events": "تاریخچه سیستمی تغییر وضعیت سفارش‌ها برای پیگیری و حسابرسی.",
  "order-items": "اقلام ثبت‌شده هر سفارش؛ مبالغ و تصاویر محصول در زمان خرید ثابت می‌مانند.",
  "order-refunds": "تعهدهای بازپرداخت وجه به مشتری؛ هر بازپرداخت در انتظار می‌ماند تا انتقال وجه ثبت یا رد شود.",
  "outbox-events": "صف رویدادهای یکپارچه‌سازی؛ این داده‌ها توسط پردازش‌های پس‌زمینه مدیریت می‌شوند.",
  "payments": "وضعیت مالی سفارش، مبالغ پرداخت‌شده و بازپرداخت‌شده.",
  "product-categories": "ارتباط داخلی محصولات و دسته‌بندی‌ها.",
  "product-media": "ارتباط و ترتیب تصاویر هر محصول.",
  "product-tags": "ارتباط داخلی محصولات و برچسب‌ها.",
  "service-accounts": "حساب‌های فنی سرویس‌ها و سطح دسترسی API آن‌ها؛ فقط مدیران تغییر دهند.",
  "staff": "حساب‌های ورود مدیران و کارکنان پنل؛ شماره همراه برای ورود استفاده می‌شود.",
  "wishlist-items": "اقلام ذخیره‌شده در فهرست علاقه‌مندی مشتریان.",
  addresses: "نشانی‌های مشتریان که در فرایند ارسال سفارش استفاده می‌شوند.",
  carts: "سبدهای خرید فعال و تبدیل‌شده مشتریان.",
  categories: "ساختار دسته‌بندی کاتالوگ؛ تغییر نشانی می‌تواند روی لینک‌های فروشگاه اثر بگذارد.",
  discounts: "قوانین کدهای تخفیف، بازه اعتبار و محدودیت مصرف آن‌ها.",
  faqs: "پرسش‌ها و پاسخ‌های متداول قابل‌نمایش در فروشگاه.",
  media: "تصاویر و فایل‌های کاتالوگ؛ متن جایگزین برای دسترس‌پذیری الزامی است.",
  orders: "سفارش‌های مشتریان؛ وضعیت و مبالغ را فقط مطابق فرایند عملیاتی تغییر دهید.",
  pages: "صفحه‌های محتوایی فروشگاه و تنظیمات انتشار و سئوی آن‌ها.",
  "product-variants": "تنوع‌های قابل‌فروش محصول شامل قیمت، موجودی و شناسه انبار.",
  products: "اطلاعات اصلی محصولات، انتشار، سئو و ارتباط با تنوع‌ها و رسانه‌ها.",
  reviews: "دیدگاه‌های مشتریان و وضعیت بررسی و انتشار آن‌ها.",
  "shipping-methods": "روش‌های ارسال، هزینه، ترتیب نمایش و شرایط ارسال رایگان.",
  tags: "برچسب‌های کمکی برای گروه‌بندی و جست‌وجوی محصولات.",
  "payment-attempts": "هر بار که مشتری برای پرداخت یک صورت‌حساب اقدام می‌کند؛ رسیدهای کارت‌به‌کارت همین‌جا بررسی می‌شوند.",
  "payment-events": "سابقه رویدادهای پرداخت که به سفارش‌ها اطلاع داده شده‌اند؛ فقط برای پیگیری خطا.",
  "payment-invoices": "صورت‌حساب هر سفارش یا بیعانه و وضعیت پرداخت و بازپرداخت آن.",
  "payment-methods": "روش‌های پرداخت قابل‌انتخاب برای مشتری، حدود مبلغ و اطلاعات اتصال درگاه.",
  "payment-refunds": "بازپرداخت‌های ثبت‌شده روی صورت‌حساب‌ها.",
  "payment-tasks": "کارهای پس‌زمینه پرداخت؛ سیستمی اجرا می‌شوند و فقط برای پیگیری خطا هستند.",
  "payment-verifications": "پاسخ‌های استعلام تراکنش از درگاه؛ فقط برای پیگیری و حسابرسی.",
  "sms-messages": "پیامک‌های صف‌شده و ارسال‌شده و نتیجه هر ارسال.",
  "sms-providers": "سرویس‌دهنده‌های ارسال پیامک و اطلاعات اتصال آن‌ها.",
};

const globalDescriptions: Record<string, string> = {
  "commerce-policy": "قواعد مرجوعی، لغو سفارش، ارسال رایگان، نظرات، موجودی و سبد خرید؛ این قواعد به مشتری نشان داده و در سفارش اعمال می‌شوند.",
  "contact-channels": "راه‌های ارتباطی فروشگاه و جاهایی از سایت که هر کدام نمایش داده می‌شود.",
  "legal-pages": "متن قوانین، حریم خصوصی و رویه بازگرداندن کالا؛ هر صفحه فقط وقتی محتوا دارد در فروشگاه نمایش داده می‌شود.",
  navigation: "پیوندهای منوی اصلی فروشگاه و ترتیب نمایش آن‌ها.",
  "sms-settings": "ارسال پیامک، شماره‌های مدیران، سقف روزانه هر شماره و روشن یا خاموش بودن هر رویداد.",
  "store-settings": "تنظیمات عمومی فروشگاه؛ تغییر این مقادیر روی سفارش و نمایش فروشگاه اثر می‌گذارد.",
};

type EntityOverrides = {
  descriptions: Record<string, string>;
  labels: Record<string, string>;
  rows: Record<string, { plural: string; singular: string }>;
};

/*
 * A label Payload translates itself (a function, or an object keyed by language with a Persian entry) is kept;
 * only a missing or non-Persian string label is replaced.
 */
const hasPersianLabel = (label: unknown) => (
  typeof label === "function"
  || (typeof label === "string" && /[\u0600-\u06ff]/u.test(label))
  || (typeof label === "object" && label !== null && "fa" in label)
);

function localizeOptions(options: Extract<Field, { type: "select" }>["options"]) {
  return options.map((option) => {
    const value = typeof option === "string" ? option : String(option.value);

    return typeof option === "string"
      ? { label: adminOptionLabels[value] ?? value, value: option }
      : {
          ...option,
          label: hasPersianLabel(option.label)
            ? option.label
            : adminOptionLabels[value] ?? `گزینه ${value}`,
        };
  });
}

function localizeField(field: Field, overrides: EntityOverrides): Field {
  const localized = { ...field } as Field;

  if ("name" in localized && typeof localized.name === "string") {
    if (!hasPersianLabel(localized.label)) {
      localized.label = overrides.labels[localized.name] ?? adminFieldLabels[localized.name] ?? `فیلد ${localized.name}`;
    }
    // A description the field sets itself wins over the one of its entity, unless it is untranslated.
    if (localized.type !== "ui" && "admin" in localized) {
      const own = localized.admin?.description;
      const translated = hasPersianLabel(own) ? undefined : overrides.descriptions[localized.name];
      const description = translated ?? own;

      if (description) {
        localized.admin = { ...localized.admin, description };
      }
    }
  }
  if (localized.type === "array" && !hasPersianLabel(localized.labels?.plural)) {
    const rows = overrides.rows[localized.name] ?? adminRowLabels[localized.name];

    if (rows) {
      localized.labels = rows;
    }
  }
  if (localized.type === "select") {
    localized.options = localizeOptions(localized.options);
  }

  return localized;
}

export function localizeCollection(config: CollectionConfig): CollectionConfig {
  const overrides = {
    descriptions: adminFieldDescriptionOverrides[config.slug] ?? {},
    labels: adminFieldLabelOverrides[config.slug] ?? {},
    rows: adminRowLabelOverrides[config.slug] ?? {},
  };
  const labels = adminCollectionLabels[config.slug];

  return {
    ...config,
    admin: {
      ...config.admin,
      description: config.admin?.description ?? entityDescriptions[config.slug],
    },
    fields: mapFields(config.fields, (field) => localizeField(field, overrides)),
    labels: labels && !hasPersianLabel(config.labels?.plural) ? labels : config.labels,
  };
}

export function localizeGlobal(config: GlobalConfig): GlobalConfig {
  return {
    ...config,
    admin: {
      ...config.admin,
      description: config.admin?.description ?? globalDescriptions[config.slug],
    },
    fields: mapFields(config.fields, (field) => localizeField(field, {
      descriptions: {},
      labels: {},
      rows: adminRowLabelOverrides[config.slug] ?? {},
    })),
  };
}
