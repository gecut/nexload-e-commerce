/*
 * The admin navigation, grouped by what a store admin does with each entry rather than by code module:
 * daily work first (orders, payments, customers), then what they maintain (catalog, content), then the
 * configuration they set once, then the read-only records they open only to investigate.
 *
 * The order of this list is the order of the groups in the nav and on the dashboard. Payload orders groups by the
 * first entity it meets, so the collections are sorted by this list before Payload sees them.
 */
export const adminNavGroups = [
  "سفارش‌ها",
  "پرداخت‌ها",
  "مشتریان",
  "کاتالوگ محصولات",
  "تعاریف سفارش اختصاصی",
  "تخفیف‌ها",
  "محتوای سایت",
  "تنظیمات فروشگاه",
  "گزارش‌ها و لاگ‌ها",
  "کاربران و دسترسی",
] as const;

type AdminNavGroup = (typeof adminNavGroups)[number];

/** Collection slug to nav group. A slug that is not listed keeps no group (hidden system collections). */
export const adminCollectionGroups: Record<string, AdminNavGroup> = {
  orders: "سفارش‌ها",
  "order-refunds": "سفارش‌ها",
  "custom-orders": "سفارش‌ها",
  "custom-order-files": "سفارش‌ها",
  "custom-order-adjustments": "سفارش‌ها",

  "payment-invoices": "پرداخت‌ها",
  "payment-attempts": "پرداخت‌ها",
  "payment-refunds": "پرداخت‌ها",
  "payment-settlements": "پرداخت‌ها",

  customers: "مشتریان",
  reviews: "مشتریان",
  inquiries: "مشتریان",
  notifications: "مشتریان",

  products: "کاتالوگ محصولات",
  "product-variants": "کاتالوگ محصولات",
  categories: "کاتالوگ محصولات",
  tags: "کاتالوگ محصولات",
  media: "کاتالوگ محصولات",

  "hat-models": "تعاریف سفارش اختصاصی",
  fabrics: "تعاریف سفارش اختصاصی",
  "hat-sizes": "تعاریف سفارش اختصاصی",
  "decoration-methods": "تعاریف سفارش اختصاصی",

  discounts: "تخفیف‌ها",

  articles: "محتوای سایت",
  "article-categories": "محتوای سایت",
  pages: "محتوای سایت",
  faqs: "محتوای سایت",

  "shipping-methods": "تنظیمات فروشگاه",
  "payment-methods": "تنظیمات فروشگاه",
  "sms-providers": "تنظیمات فروشگاه",

  "sms-messages": "گزارش‌ها و لاگ‌ها",
  "payment-verifications": "گزارش‌ها و لاگ‌ها",
  "payment-tasks": "گزارش‌ها و لاگ‌ها",
  "payment-events": "گزارش‌ها و لاگ‌ها",

  staff: "کاربران و دسترسی",
  "service-accounts": "کاربران و دسترسی",
};

/** Global slug to nav group. */
export const adminGlobalGroups: Record<string, AdminNavGroup> = {
  navigation: "محتوای سایت",
  "legal-pages": "محتوای سایت",

  "store-settings": "تنظیمات فروشگاه",
  "commerce-policy": "تنظیمات فروشگاه",
  "contact-channels": "تنظیمات فروشگاه",
  "custom-order-settings": "تنظیمات فروشگاه",
  "sms-settings": "تنظیمات فروشگاه",
};
