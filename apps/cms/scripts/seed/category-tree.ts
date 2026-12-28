import type { SourceProduct } from "./source-data";

// The storefront category tree (owner decision 2026-12-08): two seasons, each split by who
// wears the hat. The seed creates exactly these rows and files every product by this table.
export type SeedCategoryNode = {
  key: string
  parentKey: null | string
  /** The product whose first photo shows the category. */
  photoOf: string
  showOnHome: boolean
  slug: string
  sortOrder: number
  title: string
};

const audiences = [
  { key: "kids", slug: "kids", title: "بچگانه", },
  { key: "women", slug: "womens", title: "زنانه", },
  { key: "men", slug: "mens", title: "مردانه", },
] as const;

const seasons = [
  { key: "summer", slug: "summer", title: "تابستانی", parentTitle: "کلاه‌های تابستانی", },
  { key: "winter", slug: "winter", title: "زمستانی", parentTitle: "کلاه زمستانی", },
] as const;

const photoByKey: Record<string, string> = {
  "summer": "adult-baseball-cap-mix-embroidery-49970",
  "summer-kids": "boys-printed-visored-cap-49727",
  "summer-men": "black-mesh-back-cotton-cap-50487",
  "summer-women": "womens-french-beret-49869",
  "winter": "sport-fleece-lined-knit-hat-50481",
  "winter-kids": "teddy-double-pom-knit-beanie-50568",
  "winter-men": "mens-colorful-fur-knit-hat-50408",
  "winter-women": "girls-fleece-lined-knit-hat-50479",
};

function photoOf(key: string): string {
  const slug = photoByKey[key];

  if (slug === undefined) throw new Error(`No photo is chosen for the seed category ${key}.`);

  return slug;
}

export const seedCategoryTree: readonly SeedCategoryNode[] = seasons.flatMap((season, seasonIndex) => [
  {
    key: season.key,
    parentKey: null,
    photoOf: photoOf(season.key),
    showOnHome: true,
    slug: `${season.slug}-hats`,
    sortOrder: seasonIndex,
    title: season.parentTitle,
  },
  ...audiences.map((audience, audienceIndex) => ({
    key: `${season.key}-${audience.key}`,
    parentKey: season.key,
    photoOf: photoOf(`${season.key}-${audience.key}`),
    showOnHome: true,
    slug: `${season.slug}-${audience.slug}-hats`,
    sortOrder: audienceIndex,
    title: `کلاه ${audience.title} ${season.title}`,
  })),
]);

/**
 * The tree keys a product is filed under: its season parents and, under each, the audiences it
 * fits. A product for adults of no named gender goes under both women and men; a four-season accessory («چهارفصل» only) is not a hat and stays out of the tree.
 */
export function seedCategoryKeys(product: Pick<SourceProduct, "audience" | "seasons">): string[] {
  const seasonKeys = [
    // Spring and autumn are shared by both kinds, so only the season itself decides.
    ...(product.seasons.includes("تابستان") ? ["summer",] : []),
    ...(product.seasons.includes("زمستان") ? ["winter",] : []),
  ];
  const audience = new Set(product.audience);
  const unisex = audience.has("یونی‌سکس") || audience.has("بزرگسال");
  const audienceKeys = [
    ...(audience.has("کودک") || audience.has("بچگانه") ? ["kids",] : []),
    ...(unisex || audience.has("زنانه") ? ["women",] : []),
    ...(unisex || audience.has("مردانه") ? ["men",] : []),
  ];

  return seasonKeys.flatMap((season) => [
    season,
    ...audienceKeys.map((audienceKey) => `${season}-${audienceKey}`),
  ]);
}
