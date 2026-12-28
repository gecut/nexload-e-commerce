import type { SourceProduct } from "./source-data";

// The category tree of the sample shop: four parents with their children. Every product of the source names the nodes
// that it is filed under, the parent first.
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

type Branch = Pick<SeedCategoryNode, "key" | "photoOf" | "title"> & {
  children: ReadonlyArray<Pick<SeedCategoryNode, "key" | "photoOf" | "title">>
};

const branches: readonly Branch[] = [
  {
    children: [
      { key: "clothing-wear", photoOf: "plain-cotton-tshirt", title: "لباس", },
      { key: "clothing-accessories", photoOf: "classic-wrist-watch", title: "کفش و اکسسوری", },
    ],
    key: "clothing",
    photoOf: "canvas-sneakers",
    title: "پوشاک",
  },
  {
    children: [
      { key: "bags-carry", photoOf: "canvas-tote-bag", title: "کیف و کوله", },
      { key: "bags-travel", photoOf: "folding-umbrella", title: "لوازم سفر", },
    ],
    key: "bags",
    photoOf: "daily-backpack",
    title: "کیف و سفر",
  },
  {
    children: [
      { key: "home-decor", photoOf: "flower-vase", title: "دکور خانه", },
      { key: "home-kitchen", photoOf: "ceramic-bowl", title: "آشپزخانه", },
    ],
    key: "home",
    photoOf: "ceramic-mug",
    title: "خانه و آشپزخانه",
  },
  {
    children: [
      { key: "desk-stationery", photoOf: "hardcover-notebook", title: "لوازم تحریر", },
      { key: "desk-digital", photoOf: "wireless-headphones", title: "لوازم دیجیتال", },
    ],
    key: "desk",
    photoOf: "reading-desk-lamp",
    title: "میز کار",
  },
];

/** The home page shows the eight children, one full row on a desktop; the menu shows the parents. */
export const seedCategoryTree: readonly SeedCategoryNode[] = branches.flatMap(({ children, ...parent }, parentIndex) => [
  { ...parent, parentKey: null, showOnHome: false, slug: parent.key, sortOrder: parentIndex, },
  ...children.map((child, childIndex) => ({
    ...child,
    parentKey: parent.key,
    showOnHome: true,
    slug: child.key,
    sortOrder: childIndex,
  })),
]);

const knownKeys = new Set(seedCategoryTree.map(({ key }) => key));

/** The tree keys that a product is filed under. A key that the tree does not know is a mistake of the source. */
export function seedCategoryKeys({ categories, slug }: Pick<SourceProduct, "categories" | "slug">): string[] {
  const unknown = categories.filter((key) => !knownKeys.has(key));

  if (unknown.length > 0) throw new Error(`${slug} names categories that the seed does not create: ${unknown.join(", ")}`);

  return categories;
}
