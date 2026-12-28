import type { TagGroup } from "@repo/schema/catalog/tag";

import type { SourceProduct } from "./source-data";

import { seedSlug } from "./seed-helpers";

/** The filter group of each seeded tag, by slug (owner decision 2026-12-09). */
export const tagGroupBySlug: Record<string, TagGroup> = {
  "accessories-and-essentials": "style",
  "acrylic-knit": "material",
  adult: "audience",
  "affordable-bags": "promo",
  autumn: "season",
  "beret-artistic": "style",
  bestsellers: "promo",
  "bestselling-bags": "promo",
  "caps-baseball": "style",
  "cotton-yarn": "material",
  "custom-embroidery": "customization",
  "durable-fibers": "material",
  "fleece-lined-cotton": "material",
  "four-seasons": "season",
  denim: "material",
  general: "audience",
  kids: "audience",
  "knit-winter": "style",
  "logo-print": "customization",
  mens: "audience",
  "milled-felt": "material",
  "molded-plastic": "material",
  "natural-wool": "material",
  "pilgrimage-bags": "promo",
  polyester: "material",
  "practical-bags": "promo",
  "scarf-and-hat-sets": "style",
  "soft-wool": "material",
  "special-discount": "promo",
  spring: "season",
  summer: "season",
  "tripo-knit": "material",
  "twill-cotton": "material",
  unisex: "audience",
  viscose: "material",
  "waterproof-polyester": "material",
  winter: "season",
  womens: "audience",
};

/** The English slug of each seeded tag title; a title missing here gets a slug made from itself. */
const tagSlugMap: Record<string, string> = {
  "اکسسوری و ملزومات": "accessories-and-essentials",
  "الیاف مقاوم": "durable-fibers",
  "بافت اکریلیک": "acrylic-knit",
  "بافت تریپو": "tripo-knit",
  "بافت و زمستانی": "knit-winter",
  "بزرگسال": "adult",
  "بچگانه": "kids",
  "بهار": "spring",
  "پاییز": "autumn",
  "پرفروش": "bestsellers",
  "پشم طبیعی": "natural-wool",
  "پشم نرم": "soft-wool",
  "پلاستیک فشرده": "molded-plastic",
  "پلی‌استر": "polyester",
  "پلی‌استر ضدآب": "waterproof-polyester",
  "تابستان": "summer",
  "تخفیف ویژه": "special-discount",
  "چاپ لوگو": "logo-print",
  "چهارفصل": "four-seasons",
  "زمستان": "winter",
  "زنانه": "womens",
  "ست شال و کلاه": "scarf-and-hat-sets",
  "عمومی": "general",
  "فرانسوی و هنری": "beret-artistic",
  "فوتر کوبیده": "milled-felt",
  "کپ و بیسبالی": "caps-baseball",
  "کتان کج‌راه": "twill-cotton",
  "کیف های ارزان": "affordable-bags",
  "کیف های پرفروش": "bestselling-bags",
  "کیف های کاربردی": "practical-bags",
  "کیف های مناسب اربعین": "pilgrimage-bags",
  "گلدوزی اختصاصی": "custom-embroidery",
  "لی": "denim",
  "مردانه": "mens",
  "نخ پنبه": "cotton-yarn",
  "نخ پنبه توکرک": "fleece-lined-cotton",
  "ویسکوز": "viscose",
  "یونی‌سکس": "unisex",
};

export function seedTagSlug(title: string): string {
  return tagSlugMap[title] ?? seedSlug(title);
}

/** The tag titles one source product carries, without repeats. */
export function productTagTitles(product: SourceProduct): string[] {
  return [...new Set([
    ...product.tags,
    ...product.audience,
    ...product.seasons,
    ...product.materials,
    ...product.badges,
    ...(product.customizable ? product.customizationMethods : []),
  ])];
}
