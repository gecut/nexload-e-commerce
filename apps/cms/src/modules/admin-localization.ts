import type { CollectionConfig, Field, GlobalConfig } from "payload";

const entityDescriptions: Record<string, string> = {
  "auth-challenges": "سوابق یک‌بارمصرف احراز هویت مشتریان؛ این اطلاعات به‌صورت سیستمی مدیریت می‌شود.",
  "cart-items": "اقلام داخلی سبدهای خرید؛ تغییر مستقیم این داده‌ها توصیه نمی‌شود.",
  "customers": "پروفایل و وضعیت مشتریان فروشگاه؛ شماره همراه شناسه یکتای هر مشتری است.",
  "discount-redemptions": "سوابق مصرف کدهای تخفیف برای کنترل محدودیت‌ها و گزارش‌گیری.",
  "order-events": "تاریخچه سیستمی تغییر وضعیت سفارش‌ها برای پیگیری و حسابرسی.",
  "order-items": "اقلام ثبت‌شده هر سفارش؛ مبالغ و تصاویر محصول در زمان خرید ثابت می‌مانند.",
  "outbox-events": "صف رویدادهای یکپارچه‌سازی؛ این داده‌ها توسط پردازش‌های پس‌زمینه مدیریت می‌شوند.",
  "payment-attempts": "تلاش‌های اتصال هر پرداخت به درگاه و وضعیت نتیجه آن‌ها.",
  "payment-refunds": "سوابق بازپرداخت وجه و مسئول ثبت هر بازپرداخت.",
  "payment-verifications": "پاسخ‌های ثبت‌شده از راستی‌آزمایی تراکنش در درگاه.",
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
};

const globalDescriptions: Record<string, string> = {
  navigation: "پیوندهای منوی اصلی فروشگاه و ترتیب نمایش آن‌ها.",
  "store-settings": "تنظیمات عمومی فروشگاه؛ تغییر این مقادیر روی سفارش و اطلاعات تماس اثر می‌گذارد.",
};

const fieldLabels: Record<string, string> = {
  active: "فعال",
  actorId: "شناسه عامل",
  actorName: "نام عامل",
  actorType: "نوع عامل",
  addressLine: "نشانی کامل",
  addresses: "نشانی‌ها",
  aggregate: "نوع مرجع",
  aggregateId: "شناسه مرجع",
  alt: "متن جایگزین",
  amount: "مبلغ",
  answer: "پاسخ",
  attempt: "تلاش پرداخت",
  attempts: "تعداد تلاش‌ها",
  authority: "شناسه تراکنش درگاه (Authority)",
  basisPoints: "درصد تخفیف",
  body: "متن دیدگاه",
  caption: "توضیح تصویر",
  cart: "سبد خرید",
  carts: "سبدهای خرید",
  categories: "دسته‌بندی‌ها",
  category: "دسته‌بندی",
  children: "زیردسته‌ها",
  city: "شهر",
  claimedAt: "زمان دریافت برای پردازش",
  claimedBy: "پردازش‌کننده",
  code: "کد",
  codeHash: "اعتبارنامه کد",
  compareAtPrice: "قیمت پیش از تخفیف",
  consumedAt: "زمان مصرف",
  content: "محتوا",
  customer: "مشتری",
  customerSnapshot: "تصویر اطلاعات مشتری",
  defaultSeoDescription: "توضیح پیش‌فرض سئو",
  defaultSeoTitle: "عنوان پیش‌فرض سئو",
  deliveredAt: "زمان تحویل",
  deliveryEstimate: "زمان تقریبی تحویل",
  description: "توضیحات",
  discount: "تخفیف",
  discountAmount: "مبلغ تخفیف",
  discountSnapshot: "تصویر تخفیف",
  endsAt: "پایان اعتبار",
  events: "رویدادها",
  expiresAt: "زمان انقضا",
  finalAmount: "مبلغ نهایی",
  firstName: "نام",
  fixedAmount: "مبلغ ثابت تخفیف",
  freeAbove: "ارسال رایگان از مبلغ",
  fullName: "نام کامل",
  idempotencyKey: "کلید تکرارناپذیری",
  identifier: "شناسه سرویس",
  image: "تصویر",
  isDefault: "نشانی پیش‌فرض",
  isPrimary: "تصویر اصلی",
  items: "اقلام",
  kind: "نوع",
  label: "عنوان",
  lastError: "آخرین خطا",
  lastName: "نام خانوادگی",
  lineTotal: "مبلغ کل ردیف",
  maxDiscount: "حداکثر تخفیف",
  media: "رسانه",
  metadata: "اطلاعات تکمیلی",
  minSubtotal: "حداقل مبلغ سفارش",
  moderatedAt: "زمان بررسی",
  moderatedBy: "بررسی‌کننده",
  name: "نام",
  newTab: "بازشدن در زبانه جدید",
  nextAttemptAt: "زمان تلاش بعدی",
  number: "شماره سفارش",
  options: "گزینه‌ها",
  order: "سفارش",
  orderItem: "قلم سفارش",
  orderNumberPrefix: "پیشوند شماره سفارش",
  orders: "سفارش‌ها",
  outcome: "نتیجه",
  paidAmount: "مبلغ پرداخت‌شده",
  paidAt: "زمان پرداخت",
  parent: "دسته والد",
  passwordChangedAt: "زمان تغییر رمز",
  passwordFailedAttempts: "تلاش‌های ناموفق ورود",
  passwordHash: "اعتبارنامه رمز",
  passwordLockUntil: "پایان قفل ورود",
  payload: "داده رویداد",
  payment: "پرداخت",
  paymentDeadline: "مهلت پرداخت",
  paymentTimeoutMinutes: "مهلت پرداخت (دقیقه)",
  perCustomerLimit: "سقف مصرف هر مشتری",
  phone: "شماره همراه",
  phoneVerifiedAt: "زمان تأیید شماره همراه",
  plaque: "پلاک",
  postalCode: "کدپستی",
  price: "قیمت",
  product: "محصول",
  productId: "شناسه محصول",
  productSnapshot: "تصویر محصول",
  products: "محصولات",
  provider: "درگاه",
  providerData: "داده درگاه",
  providerReference: "مرجع درگاه",
  province: "استان",
  published: "منتشرشده",
  publishedAt: "زمان انتشار",
  publishedBy: "منتشرکننده",
  purpose: "هدف",
  quantity: "تعداد",
  question: "پرسش",
  rating: "امتیاز",
  reason: "دلیل",
  receivedAt: "زمان دریافت",
  recipientFirstName: "نام گیرنده",
  recipientLastName: "نام خانوادگی گیرنده",
  recipientPhone: "شماره همراه گیرنده",
  recordedAt: "زمان ثبت",
  recordedBy: "ثبت‌کننده",
  refundedAmount: "مبلغ بازپرداخت‌شده",
  refunds: "بازپرداخت‌ها",
  restock: "بازگشت موجودی",
  reviews: "دیدگاه‌ها",
  role: "نقش",
  scopes: "دسترسی‌ها",
  seoDescription: "توضیح سئو",
  seoTitle: "عنوان سئو",
  shippingAddressSnapshot: "تصویر نشانی ارسال",
  shippingAmount: "هزینه ارسال",
  shippingMethodSnapshot: "تصویر روش ارسال",
  sku: "شناسه انبار (SKU)",
  slug: "نشانی (Slug)",
  slugLock: "قفل نشانی",
  sortOrder: "ترتیب نمایش",
  startsAt: "شروع اعتبار",
  status: "وضعیت",
  stockQuantity: "موجودی",
  storeName: "نام فروشگاه",
  subtotal: "جمع جزء",
  supportEmail: "ایمیل پشتیبانی",
  supportPhone: "شماره پشتیبانی",
  tag: "برچسب",
  tags: "برچسب‌ها",
  title: "عنوان",
  token: "توکن",
  type: "نوع",
  unit: "واحد",
  unitPrice: "قیمت واحد",
  url: "پیوند",
  usageLimit: "سقف مصرف کل",
  username: "شماره همراه",
  value: "مقدار",
  variant: "تنوع محصول",
  variantId: "شناسه تنوع",
  variantTitle: "عنوان تنوع",
  variants: "تنوع‌ها",
  verifications: "راستی‌آزمایی‌ها",
  verifiedPurchase: "خرید تأییدشده",
  wishlist: "علاقه‌مندی‌ها",
};

const optionLabels: Record<string, string> = {
  abandoned: "رهاشده",
  active: "فعال",
  admin: "مدیر",
  approved: "تأییدشده",
  cancelled: "لغوشده",
  "catalog:read": "خواندن کاتالوگ",
  "change-password": "تغییر رمز",
  "commerce:write": "عملیات فروش",
  "content:read": "خواندن محتوا",
  converted: "تبدیل‌شده",
  created: "ایجادشده",
  customer: "مشتری",
  delivered: "تحویل‌شده",
  disabled: "غیرفعال",
  draft: "پیش‌نویس",
  employee: "کارمند",
  expired: "منقضی‌شده",
  failed: "ناموفق",
  fixed: "مبلغ ثابت",
  "health:diagnostics": "تشخیص سلامت",
  locked: "قفل‌شده",
  login: "ورود",
  paid: "پرداخت‌شده",
  "partially-refunded": "بازپرداخت جزئی",
  "payment-attempted": "تلاش پرداخت",
  "payments:verify": "تأیید پرداخت",
  pending: "در انتظار",
  "pending-payment": "در انتظار پرداخت",
  percentage: "درصدی",
  placed: "ثبت‌شده",
  processing: "در حال پردازش",
  published: "منتشرشده",
  redirected: "هدایت‌شده به درگاه",
  refunded: "بازپرداخت‌شده",
  rejected: "ردشده",
  "reset-password": "بازیابی رمز",
  retired: "خارج‌شده از فروش",
  service: "سرویس",
  shipped: "ارسال‌شده",
  signup: "ثبت‌نام",
  staff: "کارمند",
  succeeded: "موفق",
  system: "سیستم",
  verified: "راستی‌آزمایی‌شده",
};

const fieldDescriptions: Record<string, string> = {
  alt: "محتوای تصویر را کوتاه و دقیق برای کاربران نابینا توضیح دهید.",
  basisPoints: "درصد را با مقیاس یک‌صدم درصد ثبت کنید؛ برای نمونه ۱۵٪ برابر ۱۵۰۰ است.",
  compareAtPrice: "فقط زمانی وارد کنید که از قیمت فروش بیشتر باشد.",
  deliveryEstimate: "عبارت کوتاهی مانند «۲ تا ۴ روز کاری» وارد کنید.",
  discountSnapshot: "نسخه ثابت تخفیف در زمان ثبت سفارش است و سیستمی تولید می‌شود.",
  idempotencyKey: "برای جلوگیری از ثبت تکراری عملیات به‌صورت سیستمی تولید می‌شود.",
  orderNumberPrefix: "تنها حروف و ارقام کوتاه لاتین؛ تغییر آن فقط روی سفارش‌های جدید اثر دارد.",
  paymentDeadline: "پس از این زمان سفارش پرداخت‌نشده می‌تواند منقضی شود.",
  phone: "شماره همراه ایران با قالب 09، 98، 0098 یا ‎+98 پذیرفته می‌شود.",
  productSnapshot: "نسخه ثابت مشخصات محصول در زمان سفارش است و نباید دستی تغییر کند.",
  publishedAt: "خالی‌بودن این مقدار یعنی محتوا هنوز زمان انتشار ندارد.",
  seoDescription: "خلاصه‌ای خوانا برای نتیجه جست‌وجو؛ حداکثر ۱۷۰ نویسه.",
  seoTitle: "عنوان پیشنهادی برای موتور جست‌وجو؛ حداکثر ۷۰ نویسه.",
  sku: "شناسه یکتا و پایدار تنوع محصول در انبار.",
  slug: "بخش پایانی نشانی صفحه؛ تغییر آن می‌تواند لینک‌های موجود را خراب کند.",
  slugLock: "برای ویرایش دستی نشانی، ابتدا این گزینه را غیرفعال کنید.",
  stockQuantity: "تعداد قابل‌فروش فعلی؛ مقدار منفی پذیرفته نمی‌شود.",
};

const hasPersianLabel = (label: unknown) => (
  typeof label === "string" && /[\u0600-\u06ff]/u.test(label)
);

function localizeField(field: Field): Field {
  const localized = { ...field } as Field;
  if ("name" in localized && typeof localized.name === "string") {
    if (!hasPersianLabel(localized.label)) {
      localized.label = fieldLabels[localized.name] ?? `فیلد ${localized.name}`;
    }
    const description = fieldDescriptions[localized.name];
    if (description && localized.type !== "ui" && "admin" in localized) {
      localized.admin = { ...localized.admin, description };
    }
  }
  if (localized.type === "select") {
    localized.options = localized.options.map((option) => {
      const value = typeof option === "string" ? option : String(option.value);
      return typeof option === "string"
        ? { label: optionLabels[value] ?? value, value: option }
        : {
            ...option,
            label: hasPersianLabel(option.label)
              ? option.label
              : optionLabels[value] ?? `گزینه ${value}`,
          };
    });
  }
  if ("fields" in localized && Array.isArray(localized.fields)) {
    localized.fields = localized.fields.map(localizeField);
  }
  if (localized.type === "tabs") {
    localized.tabs = localized.tabs.map((tab) => (
      "fields" in tab ? { ...tab, fields: tab.fields.map(localizeField) } : tab
    ));
  }
  return localized;
}

export function localizeCollection(config: CollectionConfig): CollectionConfig {
  return {
    ...config,
    admin: {
      ...config.admin,
      description: config.admin?.description ?? entityDescriptions[config.slug],
    },
    fields: config.fields.map(localizeField),
  };
}

export function localizeGlobal(config: GlobalConfig): GlobalConfig {
  return {
    ...config,
    admin: {
      ...config.admin,
      description: config.admin?.description ?? globalDescriptions[config.slug],
    },
    fields: config.fields.map(localizeField),
  };
}
