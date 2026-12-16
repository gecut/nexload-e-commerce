import type { CollectionSlug, GlobalSlug } from "payload";

import { getPayload } from "payload";

import config, { commerceCollections, commerceGlobals } from "@/payload.config";

import type { SeedSummary } from "./seed-helpers";

import { seedCatalog } from "./catalog";
import { seedCommerce } from "./commerce";
import { seedContent } from "./content";
import { seedCustomOrderCatalog } from "./custom-orders";
import { seedPrincipals } from "./principals";
import { loadSourceData } from "./source-data";

// The seed does not fake these. A customer creates the custom-order rows through the custom-order
// flow with its uploads and payments. The two ledgers are written only by the payment and SMS
// event handlers (access `nobody`), so a seeded row would break their replay guard.
const runtimeWrittenCollections = new Set([
  "custom-order-adjustments",
  "custom-order-events",
  "custom-order-files",
  "custom-orders",
  "payment-settlements",
  "sms-dispatch-keys",
]);

if (
  process.env.NODE_ENV === "production"
  && process.env.CMS_SEED_ALLOW_PRODUCTION !== "true"
) {
  throw new Error(
    "CMS seed is disabled in production. Set CMS_SEED_ALLOW_PRODUCTION=true only for an intentional production seed.",
  );
}

const payload = await getPayload({ config, });
const summary: SeedSummary = {};

try {
  payload.logger.info("Starting complete KolahatBox CMS seed...");
  const principals = await seedPrincipals(payload, summary);
  const runtime = { admin: principals.admin, payload, summary, };
  const source = await loadSourceData();
  const catalog = await seedCatalog(runtime, source.products, source.posts);
  await seedContent(
    runtime,
    source.posts,
    catalog,
    principals.staffByDisplayName,
  );
  await seedCommerce(runtime, principals, catalog);
  await seedCustomOrderCatalog(runtime, catalog);
  await verifySeedCoverage();

  for (const [collection, counts] of Object.entries(summary).sort(([left], [right]) =>
    left.localeCompare(right))) {
    payload.logger.info(
      `${collection}: ${counts.created} created, ${counts.updated} updated`,
    );
  }
  payload.logger.info("Complete KolahatBox CMS seed finished successfully.");
} finally {
  await payload.destroy();
}

async function verifySeedCoverage(): Promise<void> {
  const emptyCollections: string[] = [];

  for (const collection of commerceCollections) {
    if (runtimeWrittenCollections.has(collection.slug)) continue;
    const count = await payload.count({
      collection: collection.slug as CollectionSlug,
      overrideAccess: true,
    });

    if (count.totalDocs === 0) emptyCollections.push(collection.slug);
  }
  for (const global of commerceGlobals) {
    await payload.findGlobal({
      depth: 0,
      overrideAccess: true,
      slug: global.slug as GlobalSlug,
    });
  }
  if (emptyCollections.length > 0) {
    throw new Error(`Seed coverage failed for: ${emptyCollections.join(", ")}`);
  }
}
