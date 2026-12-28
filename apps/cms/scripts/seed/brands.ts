import type { Brand } from "@/generated/payload-types";

import type { SeedRuntime } from "./seed-helpers";

import { upsert, upsertMedia } from "./seed-helpers";
import { seedAssetFilename, seedAssetPath } from "./source-data";

type SeedBrand = { slug: string; title: string };

/** Invented brands. The products of the source name theirs by slug; one without a brand has none, as many in a real shop. */
export const seedBrands: readonly SeedBrand[] = [
  { slug: "nakhvar", title: "نخ‌وار", },
  { slug: "koohgam", title: "کوه‌گام", },
  { slug: "chideman", title: "چیدمان", },
  { slug: "daftarak", title: "دفترک", },
  { slug: "avaz", title: "آواز", },
];

/** Writes the brands with their logos. Returns them by slug. */
export async function seedBrandRows(runtime: SeedRuntime): Promise<Map<string, Brand>> {
  const brandsBySlug = new Map<string, Brand>();

  for (const { slug, title } of seedBrands) {
    const logoPath = `/images/brands/${slug}.png`;
    const logo = await upsertMedia(runtime, {
      alt: `لوگوی ${title}`,
      filename: seedAssetFilename(logoPath),
      filePath: seedAssetPath(logoPath),
    });
    const brand = await upsert(runtime, "brands", { slug: { equals: slug, }, }, { logo: logo.id, slug, slugLock: false, title, });

    brandsBySlug.set(slug, brand);
  }

  return brandsBySlug;
}
