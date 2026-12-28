import { defaultHomeSections } from "@repo/schema/content/home-sections-rules";

import type { ContactChannel } from "@/generated/payload-types";

/** The globals that a new shop starts with. The staff change them in the panel afterwards. */
export const seedNavigationItems = [
  { label: "خانه", newTab: false, sortOrder: 0, url: "/", },
  { label: "فروشگاه", newTab: false, sortOrder: 1, url: "/shop", },
  { label: "مجله", newTab: false, sortOrder: 2, url: "/blogs", },
  { label: "درباره ما", newTab: false, sortOrder: 3, url: "/about-us", },
  { label: "تماس با ما", newTab: false, sortOrder: 4, url: "/contact", },
  { label: "همکاری", newTab: false, sortOrder: 5, url: "/cooperation", },
];

/** Every section of the home page, in the default order and form. */
export const seedHomeSections = defaultHomeSections.map((section) => ({ ...section, }));

export const seedContactChannels: NonNullable<ContactChannel["channels"]> = [
  { handle: "+982151701000", kind: "phone", placements: ["footer", "contact-page",], },
  { handle: "support@kolahatbox.com", kind: "email", placements: ["footer", "contact-page",], },
];

// The days agree with the default of the return policy (`commercePolicyDefaults.returns.windowDays`).
const purchaseNotes = [
  "ارسال به سراسر کشور با پست پیشتاز، تیپاکس یا پیک",
  "بسته‌بندی در جعبه محافظ ضدضربه",
  "۷ روز مهلت بازگرداندن کالا",
  "ضمانت اصالت کالا",
  "پرداخت امن با کارت‌های شتاب",
].join("\n");

const careGuide = [
  "کلاهی که پشت آن سگک، چسبک یا بند دارد، برای دور سر ۵۴ تا ۶۲ سانتی‌متر تنظیم می‌شود.",
  "برای ماندگاری فرم، رنگ و دوخت، کلاه را با آب ولرم (کمتر از ۳۰ درجه) و ابر نرم بشویید و در ماشین لباسشویی نگذارید.",
  "اگر کلاه خیس شد، داخل آن را با حوله نرم پر کنید تا بدون تغییر فرم خشک شود.",
].join("\n");

export const seedStoreSettings = {
  defaultSeoDescription: "فروشگاه تخصصی کلاه با موجودی واقعی، قیمت تعدادی و ارسال سراسری.",
  defaultSeoTitle: "کلاهت‌باکس | فروشگاه تخصصی کلاه",
  orderNumberPrefix: "KBX",
  paymentTimeoutMinutes: 20,
  productPage: { careGuide, purchaseNotes, },
  storeName: "کلاهت‌باکس",
};
