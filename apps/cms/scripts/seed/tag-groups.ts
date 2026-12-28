import type { TagGroup } from "@repo/schema/catalog/tag";

type SeedTag = { group: TagGroup; slug: string };

/** The slug and the filter group of every tag that the products of the source carry. */
const seedTagsByTitle: Record<string, SeedTag> = {
  "استیل": { group: "material", slug: "steel", },
  "بی‌سیم": { group: "style", slug: "wireless", },
  "پاییز": { group: "season", slug: "autumn", },
  "پرفروش": { group: "promo", slug: "bestsellers", },
  "پشم": { group: "material", slug: "wool", },
  "تابستان": { group: "season", slug: "summer", },
  "چوب": { group: "material", slug: "wood", },
  "چیدمان خانه": { group: "style", slug: "home-styling", },
  "زمستان": { group: "season", slug: "winter", },
  "سرامیک": { group: "material", slug: "ceramic", },
  "سفر": { group: "style", slug: "travel", },
  "ضدآب": { group: "style", slug: "water-resistant", },
  "کاغذ": { group: "material", slug: "paper", },
  "کتان": { group: "material", slug: "linen", },
  "کودک": { group: "audience", slug: "kids", },
  "نخ پنبه": { group: "material", slug: "cotton", },
  "هدیه": { group: "promo", slug: "gift-ideas", },
  "یونی‌سکس": { group: "audience", slug: "unisex", },
};

export function seedTag(title: string): SeedTag {
  const tag = seedTagsByTitle[title];

  if (!tag) throw new Error(`The seed tag ${title} has no slug and no group.`);

  return tag;
}
