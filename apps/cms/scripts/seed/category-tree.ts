import type { SourceProduct } from "./source-data";

// The storefront category tree (owner decision 2026-12-08): two seasons, each split by who
// wears the hat. Both seeds create exactly these rows and file every product by this table.
export type SeedCategoryNode = {
  key: string
  parentKey: null | string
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

export const seedCategoryTree: readonly SeedCategoryNode[] = seasons.flatMap((season, seasonIndex) => [
  {
    key: season.key,
    parentKey: null,
    showOnHome: true,
    slug: `${season.slug}-hats`,
    sortOrder: seasonIndex,
    title: season.parentTitle,
  },
  ...audiences.map((audience, audienceIndex) => ({
    key: `${season.key}-${audience.key}`,
    parentKey: season.key,
    showOnHome: true,
    slug: `${season.slug}-${audience.slug}-hats`,
    sortOrder: audienceIndex,
    title: `کلاه ${audience.title} ${season.title}`,
  })),
]);

/**
 * The tree keys a product is filed under: its season parents and, under each, the audiences it
 * fits. Seed products carry no gender, so a unisex or adult product goes under both women and
 * men; a four-season accessory («چهارفصل» only) is not a hat and stays out of the tree.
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
