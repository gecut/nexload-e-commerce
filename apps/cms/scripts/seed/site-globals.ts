/**
 * The navigation and store-settings values both seeds write: the development seed through the
 * Local API and the production seed over REST. One table keeps the two from drifting.
 */
export const seedNavigationItems = [
  { label: "خانه", newTab: false, sortOrder: 0, url: "/", },
  { label: "فروشگاه", newTab: false, sortOrder: 1, url: "/shop", },
  { label: "مجله", newTab: false, sortOrder: 2, url: "/blogs", },
  { label: "درباره ما", newTab: false, sortOrder: 3, url: "/about-us", },
  { label: "تماس با ما", newTab: false, sortOrder: 4, url: "/contact", },
  { label: "همکاری", newTab: false, sortOrder: 5, url: "/cooperation", },
];

// The product-page copy the v1 migration `product_page_copy` backfilled. The v2 baseline starts
// from an empty database, so the seed writes it instead.
const purchaseNotes = [
  "ارسال به سراسر کشور با پست پیشتاز، تیپاکس یا پیک",
  "بسته‌بندی در جعبه محافظ ضدضربه",
  "۷ روز ضمانت بازگشت",
  "ضمانت اصالت کالا",
  "پرداخت امن با کارت‌های شتاب",
].join("\n");

const careGuide = [
  "سگک یا بند تنظیم پشت کلاه، آن را برای دور سر ۵۴ تا ۶۲ سانتی‌متر اندازه می‌کند.",
  "برای ماندگاری فرم نقاب و دوخت گلدوزی، کلاه را با آب ولرم (کمتر از ۳۰ درجه) و ابر نرم بشویید و در ماشین لباسشویی نگذارید.",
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
