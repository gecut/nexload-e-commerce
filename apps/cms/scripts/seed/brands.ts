import type { Brand } from "@/generated/payload-types";

import type { SeedRuntime } from "./seed-helpers";

import { upsert, upsertMedia } from "./seed-helpers";
import { seedAssetFilename, seedAssetPath } from "./source-data";

type SeedBrand = { products: readonly string[]; slug: string; title: string };

/** Invented brands with the products that carry them. A product that no brand names has none, as many in a real shop. */
export const seedBrands: readonly SeedBrand[] = [
  {
    products: [
      "foldable-sun-visor-cap-49853",
      "girls-summer-sun-visor-49835",
      "honeycomb-shaded-sun-visor-brim-49810",
      "plastic-sun-visor-headband-49807",
      "custom-embroidered-sun-hat-49860",
    ],
    slug: "aftabak",
    title: "آفتابک",
  },
  {
    products: [
      "printed-fur-knit-beanie-50574",
      "sport-fleece-lined-knit-hat-50481",
      "girls-fleece-lined-knit-hat-50479",
      "mens-black-fur-knit-hat-50413",
      "mens-colorful-fur-knit-hat-50408",
      "smile-fur-knit-hat-50464",
    ],
    slug: "barfino",
    title: "برفینو",
  },
  {
    products: [
      "trendy-bow-knit-beanie-50560",
      "teddy-double-pom-knit-beanie-50568",
      "single-pom-embroidered-knit-hat-50333",
      "black-heartbeat-knit-hat-50425",
      "colorful-mix-knit-hat-50421",
    ],
    slug: "nakhvar",
    title: "نخ‌وار",
  },
  {
    products: ["shaded-outdoor-hiking-hat-49743", "teddy-folding-earmuffs-premium-50391", "teddy-folding-earmuffs-50389"],
    slug: "koohgam",
    title: "کوه‌گام",
  },
  {
    products: ["womens-three-way-knit-mini-scarf-50416", "womens-ribbed-headband-50379", "womens-french-beret-49869"],
    slug: "tarineh",
    title: "تارینه",
  },
  {
    products: [
      "black-mesh-back-cotton-cap-50487",
      "white-cotton-visored-cap-50189",
      "adult-baseball-cap-mix-embroidery-49970",
      "embroidered-denim-visored-cap-49775",
    ],
    slug: "labehdooz",
    title: "لبه‌دوز",
  },
  {
    products: [
      "kids-autumn-fantasy-beanie-50549",
      "kids-patterned-autumn-knit-hat-50535",
      "kids-doll-knit-hat-50477",
      "kids-playful-printed-knit-hat-50298",
      "boys-printed-visored-cap-49727",
    ],
    slug: "ranginoo",
    title: "رنگینو",
  },
];

/** Writes the brands with their logos. Returns the brand of each product slug that has one. */
export async function seedBrandRows(runtime: SeedRuntime): Promise<Map<string, Brand>> {
  const brandByProductSlug = new Map<string, Brand>();

  for (const { products, slug, title } of seedBrands) {
    const logoPath = `/images/brands/${slug}.png`;
    const logo = await upsertMedia(runtime, {
      alt: `لوگوی ${title}`,
      filename: seedAssetFilename(logoPath),
      filePath: seedAssetPath(logoPath),
    });
    const brand = await upsert(runtime, "brands", { slug: { equals: slug, }, }, { logo: logo.id, slug, slugLock: false, title, });

    for (const product of products) brandByProductSlug.set(product, brand);
  }

  return brandByProductSlug;
}
