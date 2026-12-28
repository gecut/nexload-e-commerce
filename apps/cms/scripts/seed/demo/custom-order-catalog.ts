import type { CustomOrderSetting } from "@/generated/payload-types";

import { seedGlobalOnce } from "@/modules/content";

import type { SeedCatalog } from "../catalog";
import type { SeedRuntime } from "../seed-helpers";

import { requiredSeedValue, SEED_CONTEXT, upsert } from "../seed-helpers";

// Sample custom-order catalog for the demo only. Every value here is business data the owner enters
// in the admin panel (custom-order business design, §1), so the other levels never write it. The bolt and consumption figures follow the worked example of that document.
const sizes = ["S", "M", "L", "XL"] as const;

const methods = [
  { sortOrder: 0, title: "چاپ", unitPrice: 15_000, },
  { sortOrder: 1, title: "گلدوزی تخت", unitPrice: 25_000, },
  { sortOrder: 2, title: "گلدوزی برجسته", unitPrice: 40_000, },
] as const;

const fabrics = [
  {
    boltLengthCm: 4_000,
    boltPrice: 4_800_000,
    colors: [
      { available: true, code: "black", hex: "#1a1a1a", title: "مشکی", },
      { available: true, code: "white", hex: "#f5f5f5", title: "سفید", },
      { available: true, code: "navy", hex: "#1f2a44", title: "سرمه‌ای", },
      { available: false, code: "red", hex: "#b3261e", title: "قرمز", },
    ],
    sortOrder: 0,
    title: "کتان کج‌راه",
  },
  {
    boltLengthCm: 3_000,
    boltPrice: 3_900_000,
    colors: [
      { available: true, code: "black", hex: "#111111", title: "مشکی", },
      { available: true, code: "gray", hex: "#8a8a8a", title: "طوسی", },
    ],
    sortOrder: 1,
    title: "پلی‌استر ضدآب",
  },
] as const;

const models = [
  {
    consumptionCm: 25,
    description: "کلاه کپ شش‌ترک با نقاب خمیده؛ مناسب چاپ و گلدوزی لوگو.",
    laborPrice: 90_000,
    minimumOrderQuantity: 50,
    slug: "six-panel-cap",
    sortOrder: 0,
    title: "کپ شش‌ترک",
  },
  {
    consumptionCm: 30,
    description: "کلاه آفتابی لبه‌دار برای رویدادهای فضای باز.",
    laborPrice: 110_000,
    minimumOrderQuantity: 100,
    slug: "bucket-hat",
    sortOrder: 1,
    title: "کلاه باکت",
  },
] as const;

export async function seedCustomOrderCatalog(
  runtime: SeedRuntime,
  catalog: SeedCatalog,
): Promise<void> {
  const sizeIds: number[] = [];

  for (const [sortOrder, title] of sizes.entries()) {
    const size = await upsert(runtime, "hat-sizes", { title: { equals: title, }, }, { active: true, sortOrder, title, });
    sizeIds.push(size.id);
  }

  const methodIds: number[] = [];

  for (const method of methods) {
    const created = await upsert(runtime, "decoration-methods", { title: { equals: method.title, }, }, {
      active: true,
      ...method,
    });
    methodIds.push(created.id);
  }

  const fabricIds: number[] = [];

  for (const fabric of fabrics) {
    const created = await upsert(runtime, "fabrics", { title: { equals: fabric.title, }, }, {
      active: true,
      ...fabric,
      colors: fabric.colors.map((color) => ({ ...color, })),
    });
    fabricIds.push(created.id);
  }

  const image = requiredSeedValue([...catalog.mediaByPath.values()][0], "a seeded media item");
  const [printId, flatEmbroideryId, raisedEmbroideryId] = methodIds;

  for (const model of models) {
    await upsert(runtime, "hat-models", { slug: { equals: model.slug, }, }, {
      active: true,
      allowedFabrics: fabricIds,
      allowedSizes: sizeIds,
      image: image.id,
      placements: [
        {
          allowedMethods: [printId, flatEmbroideryId, raisedEmbroideryId].filter((id) => id !== undefined),
          code: "front",
          title: "جلو",
        },
        {
          allowedMethods: [printId, flatEmbroideryId].filter((id) => id !== undefined),
          code: "side",
          title: "بغل",
        },
        {
          allowedMethods: [printId].filter((id) => id !== undefined),
          code: "back",
          title: "پشت",
        },
      ],
      slugLock: false,
      ...model,
    });
  }

  const settings: Partial<CustomOrderSetting> = {
    fullBoltDiscountBasisPoints: 500,
    quantityTiers: [
      { discountBasisPoints: 300, minimumQuantity: 200, },
      { discountBasisPoints: 700, minimumQuantity: 500, },
      { discountBasisPoints: 1_200, minimumQuantity: 1_000, },
    ],
  };

  await seedGlobalOnce(runtime.payload, "custom-order-settings", settings, SEED_CONTEXT);
}
