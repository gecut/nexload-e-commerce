/**
 * The closed home page. Staff may order the sections, pick a ready-made variant, show or hide a section and change the
 * banner photo; everything else is code. This module has no imports, so the panel and the storefront can both read it.
 */

/** The look of the hero. It is always the first section and always visible, so it is not in `homeSections`. */
export const heroVariants = ["full", "compact"] as const;

export type HeroVariant = (typeof heroVariants)[number];

export const heroVariantLabels = {
  full: "تمام‌صفحه",
  compact: "کوتاه",
} as const satisfies Record<HeroVariant, string>;

/** Every section in its default order. The first variant of a section is its default. */
export const homeSections = {
  about: { defaultVisible: true, label: "درباره ما", variants: ["story"], },
  brands: { defaultVisible: true, label: "برندها", variants: ["marquee"], },
  categories: { defaultVisible: true, label: "دسته‌بندی‌ها", variants: ["tiles", "grid"], },
  products: { defaultVisible: true, label: "محصولات تازه", variants: ["band", "grid"], },
  "custom-order": { defaultVisible: true, label: "سفارش اختصاصی", variants: ["panel"], },
  banner: { defaultVisible: true, label: "بنر", variants: ["split", "overlay"], },
  portfolio: { defaultVisible: false, label: "نمونه‌کارها", variants: ["gallery"], },
  articles: { defaultVisible: true, label: "مقاله‌ها", variants: ["carousel", "grid"], },
  faq: { defaultVisible: true, label: "پرسش‌های متداول", variants: ["hub"], },
} as const satisfies Record<string, { defaultVisible: boolean; label: string; variants: readonly [string, ...string[]] }>;

export type HomeSectionKey = keyof typeof homeSections;

export type HomeSectionVariant = (typeof homeSections)[HomeSectionKey]["variants"][number];

export const homeSectionKeys = Object.keys(homeSections) as HomeSectionKey[];

/** The word staff read for each variant. Two sections that share a variant share its word. */
export const homeVariantLabels = {
  story: "متن و تصویر متحرک",
  marquee: "ردیف متحرک",
  tiles: "تصویرهای کوچک",
  grid: "کارت‌ها در چند ردیف",
  band: "یک ردیف با زمینه رنگی",
  panel: "کادر رنگی",
  split: "متن کنار تصویر",
  overlay: "متن در گوشه تصویر",
  gallery: "گالری تصویر",
  carousel: "یک ردیف ورق‌زدنی",
  hub: "پرسش‌ها با دسته‌بندی",
} as const satisfies Record<HomeSectionVariant, string>;

/** The photos the banner accepts. Media are stored inside 1920×1920, so `recommended` is the largest useful size. */
export const homeBannerRule = {
  minimumHeight: 720,
  minimumWidth: 1280,
  ratio: 16 / 9,
  recommendedHeight: 1080,
  recommendedWidth: 1920,
  tolerance: 0.03,
} as const;
