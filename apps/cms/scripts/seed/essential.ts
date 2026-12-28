import type { DataFromGlobalSlug, GlobalSlug } from "payload";

import { legalPageDefaultTitles } from "@repo/schema/content/legal-pages";

import { seedGlobalOnce } from "@/modules/content";

import type { SeedRuntime } from "./seed-helpers";

import { recordSeedAction, SEED_CONTEXT } from "./seed-helpers";
import { seedShippingRows } from "./shipping-rows";
import { seedContactChannels, seedHomeSections, seedNavigationItems, seedStoreSettings } from "./site-globals";

async function createGlobal<TSlug extends GlobalSlug>(
  { payload, summary }: SeedRuntime,
  slug: TSlug,
  data: Partial<DataFromGlobalSlug<TSlug>>,
): Promise<void> {
  if (await seedGlobalOnce(payload, slug, data, SEED_CONTEXT)) recordSeedAction(summary, `global:${slug}`, "created");
}

/** A home page that somebody started and did not publish yet is not missing: it has versions and no row. */
async function createHomePage(runtime: SeedRuntime): Promise<void> {
  const versions = await runtime.payload.findGlobalVersions({ depth: 0, limit: 1, slug: "home-page", });

  if (versions.totalDocs > 0) return;
  await createGlobal(runtime, "home-page", { _status: "published", sections: seedHomeSections, });
}

async function createShippingMethods({ admin, payload, summary }: SeedRuntime): Promise<void> {
  for (const row of seedShippingRows) {
    const { totalDocs } = await payload.count({ collection: "shipping-methods", where: { code: { equals: row.code, }, }, });

    if (totalDocs > 0) continue;
    await payload.create({
      collection: "shipping-methods",
      context: SEED_CONTEXT,
      data: { active: true, ...row, },
      overrideAccess: true,
      user: admin,
    });
    recordSeedAction(summary, "shipping-methods", "created");
  }
}

/**
 * What a shop needs before its first order. Every part is created only when it is missing, so a later run never
 * overwrites what the staff changed.
 */
export async function seedEssential(runtime: SeedRuntime): Promise<void> {
  await createGlobal(runtime, "navigation", { items: seedNavigationItems, });
  await createGlobal(runtime, "store-settings", seedStoreSettings);
  await createGlobal(runtime, "contact-channels", { channels: seedContactChannels, });
  // No values: the defaults of the fields make the row.
  await createGlobal(runtime, "commerce-policy", {});
  // Titles only: the owner writes the legal texts.
  await createGlobal(runtime, "legal-pages", {
    privacy: { title: legalPageDefaultTitles.privacy, },
    returns: { title: legalPageDefaultTitles.returns, },
    terms: { title: legalPageDefaultTitles.terms, },
  });
  await createHomePage(runtime);
  await createShippingMethods(runtime);
}
