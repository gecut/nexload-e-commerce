import { dailyCollections } from "./daily-collections.constants";

/*
 * The admin navigation. The lists of the daily work stand above the groups, in a block of their own
 * (`admin/rail/daily-links.comp.tsx`). The groups follow what a store admin does with each entry rather than the code
 * module: what they maintain (catalog, custom-order options, content), then money, then the configuration they set
 * once, then the technical records they open only to investigate.
 *
 * The order of this list is the order of the groups in the nav and on the dashboard. Payload orders groups by the
 * first entity it meets, so the collections are sorted by this list before Payload sees them.
 */
export const adminNavGroups = [
  "محصولات و تخفیف",
  "گزینه‌های سفارش اختصاصی",
  "محتوای سایت",
  "پرداخت و بازگشت وجه",
  "تنظیمات فروشگاه",
  "کاربران و دسترسی",
  "گزارش‌های فنی",
] as const;

export type AdminNavGroup = (typeof adminNavGroups)[number];

/**
 * Collection slug to nav group. `false` takes a collection out of Payload's groups and keeps its pages. A slug that is
 * not listed keeps no group: hidden system collections, and `custom-order-files`, which nobody may read.
 */
export const adminCollectionGroups: Record<string, AdminNavGroup | false> = {
  ...Object.fromEntries(dailyCollections.map((slug) => [slug, false as const])),

  "product-variants": "محصولات و تخفیف",
  categories: "محصولات و تخفیف",
  tags: "محصولات و تخفیف",
  brands: "محصولات و تخفیف",
  media: "محصولات و تخفیف",
  discounts: "محصولات و تخفیف",

  "hat-models": "گزینه‌های سفارش اختصاصی",
  fabrics: "گزینه‌های سفارش اختصاصی",
  "hat-sizes": "گزینه‌های سفارش اختصاصی",
  "decoration-methods": "گزینه‌های سفارش اختصاصی",

  articles: "محتوای سایت",
  "article-categories": "محتوای سایت",
  pages: "محتوای سایت",
  faqs: "محتوای سایت",

  "order-refunds": "پرداخت و بازگشت وجه",
  "payment-invoices": "پرداخت و بازگشت وجه",
  "payment-attempts": "پرداخت و بازگشت وجه",
  "payment-refunds": "پرداخت و بازگشت وجه",
  "payment-settlements": "پرداخت و بازگشت وجه",
  "custom-order-adjustments": "پرداخت و بازگشت وجه",

  "shipping-methods": "تنظیمات فروشگاه",
  "payment-methods": "تنظیمات فروشگاه",
  "sms-providers": "تنظیمات فروشگاه",

  staff: "کاربران و دسترسی",
  "service-accounts": "کاربران و دسترسی",

  notifications: "گزارش‌های فنی",
  "sms-messages": "گزارش‌های فنی",
  "payment-verifications": "گزارش‌های فنی",
  "payment-tasks": "گزارش‌های فنی",
  "payment-events": "گزارش‌های فنی",
};

/** Global slug to nav group. */
export const adminGlobalGroups: Record<string, AdminNavGroup> = {
  "custom-order-settings": "گزینه‌های سفارش اختصاصی",

  "home-page": "محتوای سایت",
  navigation: "محتوای سایت",
  "contact-channels": "محتوای سایت",
  "legal-pages": "محتوای سایت",

  "store-settings": "تنظیمات فروشگاه",
  "commerce-policy": "تنظیمات فروشگاه",
  "sms-settings": "تنظیمات فروشگاه",
};
