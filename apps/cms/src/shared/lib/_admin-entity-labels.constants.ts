/*
 * Persian names for the collections that SDK plugins add (SMS and payments): those ship with English labels
 * derived from their slug. The shop's own collections set their labels where they are defined.
 */
export const adminCollectionLabels: Record<string, { plural: string; singular: string }> = {
  "payment-attempts": { plural: "تلاش‌های پرداخت", singular: "تلاش پرداخت" },
  "payment-events": { plural: "رویدادهای پرداخت", singular: "رویداد پرداخت" },
  "payment-invoices": { plural: "صورت‌حساب‌ها", singular: "صورت‌حساب" },
  "payment-methods": { plural: "روش‌های پرداخت", singular: "روش پرداخت" },
  "payment-refunds": { plural: "بازپرداخت‌های درگاه", singular: "بازپرداخت درگاه" },
  "payment-tasks": { plural: "کارهای پرداخت", singular: "کار پرداخت" },
  "payment-verifications": { plural: "استعلام‌های درگاه", singular: "استعلام درگاه" },
  "sms-messages": { plural: "پیامک‌های ارسالی", singular: "پیامک ارسالی" },
  "sms-providers": { plural: "سرویس‌دهنده‌های پیامک", singular: "سرویس‌دهنده پیامک" },
};

/*
 * A field name that means something else in one collection than the shared label says. Checked before the shared
 * labels, and only for a field that has no Persian label of its own.
 */
export const adminFieldLabelOverrides: Record<string, Record<string, string>> = {
  "payment-attempts": { number: "شماره کارت" },
  "payment-events": { name: "نوع رویداد", payload: "داده رویداد" },
  "payment-methods": { mode: "حالت درگاه", number: "شماره کارت", type: "نوع درگاه" },
  "payment-tasks": { kind: "نوع کار", payload: "داده کار" },
  "sms-messages": { mode: "روش ارسال", provider: "سرویس‌دهنده", providerData: "پاسخ سرویس‌دهنده" },
  "sms-providers": { title: "نام", type: "نوع سرویس‌دهنده" },
};

/* Persian help text for SDK fields whose description ships in English. Replaces only a non-Persian description. */
export const adminFieldDescriptionOverrides: Record<string, Record<string, string>> = {
  "payment-invoices": { ref: "موجودیتی که این صورت‌حساب برای پرداخت آن صادر شده است." },
  "payment-methods": {
    adjustmentPercent: "درصدی که به مبلغ صورت‌حساب اضافه می‌شود (عدد منفی یعنی کسر)؛ بیشتر از ۱۰۰- و حداکثر ۱۰۰.",
    credentialsInput: "فقط‌نوشتنی؛ در مرورگر رمز می‌شود. برای نگه‌داشتن اطلاعات ثبت‌شده خالی بگذارید.",
    logo: "نشانی تصویر لوگو که به مشتری نشان داده می‌شود.",
  },
  "payment-verifications": {
    successKey: "فقط در استعلام‌های موفق پر می‌شود تا برای هر شناسه درگاه بیش از یک موفقیت ثبت نشود.",
  },
  "sms-messages": {
    claims: "دفعاتی که پردازشگر از آخرین گزارش، پیام را برداشته است؛ اگر بیش از حد برداشته شود و گزارشی نیاید، ناموفق می‌شود.",
    heldTries: "تلاش‌هایی که به‌خاطر اشکال در تنظیم سرویس‌دهنده (حساب، اطلاعات اتصال، قالب) نگه داشته شده‌اند و از سقف تلاش کم نمی‌کنند.",
    tokens: "برای قالب‌های حساس نمایش داده نمی‌شود و پس از ارسال یا شکست پیام حساس پاک می‌شود.",
  },
  "sms-providers": {
    credentialsInput: "فقط‌نوشتنی؛ در مرورگر رمز می‌شود. برای نگه‌داشتن اطلاعات ثبت‌شده خالی بگذارید.",
    isActive: "همیشه دقیقاً یک سرویس‌دهنده فعال است؛ فعال‌کردن این مورد بقیه را غیرفعال می‌کند.",
    sender: "شماره خط ارسال، اگر سرویس‌دهنده به آن نیاز دارد (برای الگوهای کاوه‌نگار لازم نیست).",
  },
};

type RowLabels = { plural: string; singular: string };

/* Row names of array fields, by field name: Payload builds the «افزودن …» button and row titles from them. */
export const adminRowLabels: Record<string, RowLabels> = {
  adminPhones: { plural: "شماره‌های مدیران", singular: "شماره مدیر" },
  cards: { plural: "کارت‌ها", singular: "کارت" },
  channels: { plural: "کانال‌ها", singular: "کانال" },
  colors: { plural: "رنگ‌ها", singular: "رنگ" },
  items: { plural: "اقلام", singular: "قلم" },
  placements: { plural: "محل‌های چاپ", singular: "محل چاپ" },
  pricingTiers: { plural: "پله‌های قیمت", singular: "پله قیمت" },
  quantityTiers: { plural: "پله‌های تعداد", singular: "پله تعداد" },
};

/* A row name that means something else in one collection or global than the shared one says. */
export const adminRowLabelOverrides: Record<string, Record<string, RowLabels>> = {
  navigation: { items: { plural: "پیوندها", singular: "پیوند" } },
};
