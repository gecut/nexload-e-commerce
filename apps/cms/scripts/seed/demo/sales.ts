import { createLocalReq } from "payload";

import type { ProductVariant } from "@/generated/payload-types";

import { applySaleBoundaries } from "@/modules/catalog/sale-boundaries.job";
import { refreshSalesScores } from "@/modules/catalog/sales-score.job";

import type { SeedCatalog } from "../catalog";
import type { SeedClock } from "../seed-clock";
import type { SeedRuntime } from "../seed-helpers";

import { daysBefore, recordSeedAction, requiredMapValue, requiredSeedValue, SEED_CONTEXT } from "../seed-helpers";
import { demoProducts } from "./order-scenarios";

/** `from` and `until` are days from the run. A sale without `variants` covers every variant of the product. */
type DemoSale = { from: number; price: number; slug: string; until: number; variants?: readonly number[] };

const demoSales: readonly DemoSale[] = [
  { from: -8, price: 139_000, slug: demoProducts.printed, until: 5, },
  { from: -4, price: 69_000, slug: demoProducts.heartbeat, until: 12, },
  { from: -9, price: 199_000, slug: demoProducts.denim, until: 2, variants: [0], },
  { from: 3, price: 289_000, slug: "girls-fleece-lined-knit-hat-50479", until: 10, },
  { from: -30, price: 159_000, slug: demoProducts.colorFur, until: -20, },
];

const HOUR = 3_600_000;
const HALF_HOUR = HOUR / 2;

/** The whole hour in Tehran (UTC+03:30) at or before `date`: the shop shows the end of a sale, and staff choose whole hours. */
function wholeTehranHour(date: Date): string {
  return new Date(Math.floor((date.getTime() + HALF_HOUR) / HOUR) * HOUR - HALF_HOUR).toISOString();
}

/** The storefront is not there to refresh while the seed runs. */
const noStorefront = { send: () => Promise.resolve(), };

/**
 * The window that a variant needs now, or null when its stored one still tells the same story. A running sale is only
 * made longer: its start never moves, because orders of its first days were sold at its price.
 */
export function saleToStore(
  { from, price, until }: DemoSale,
  stored: Pick<ProductVariant, "saleFrom" | "salePrice" | "saleUntil">,
  now: Date,
): null | { saleFrom: string; salePrice: number; saleUntil: string } {
  const window = {
    saleFrom: wholeTehranHour(daysBefore(now, -from)),
    salePrice: price,
    saleUntil: wholeTehranHour(daysBefore(now, -until)),
  };

  if (!stored.saleFrom || !stored.saleUntil) return window;
  // Over is over; a running and a coming sale must still be what they were at the first run.
  if (until <= 0) return null;
  if (from > 0) return Date.parse(stored.saleFrom) > now.getTime() ? null : window;

  return Date.parse(stored.saleUntil) > now.getTime() ? null : { ...window, saleFrom: stored.saleFrom, };
}

export async function seedSales(runtime: SeedRuntime, catalog: SeedCatalog): Promise<void> {
  for (const sale of demoSales) {
    const variants = requiredMapValue(catalog.variantsByProductSlug, sale.slug);

    for (const index of sale.variants ?? variants.keys()) {
      const variant = requiredSeedValue(variants[index], `variant ${index} of ${sale.slug}`);
      const data = saleToStore(sale, variant, runtime.now);

      if (!data) continue;
      await runtime.payload.update({
        collection: "product-variants",
        context: SEED_CONTEXT,
        data,
        id: variant.id,
        overrideAccess: true,
        user: runtime.admin,
      });
      recordSeedAction(runtime.summary, "product-variants", "updated");
    }
  }
}

/** Brings the two numbers that the shop's jobs keep up to date, as the jobs would find nothing to do afterwards. */
export async function refreshCatalogNumbers(runtime: SeedRuntime, clock: SeedClock): Promise<void> {
  clock.moveTo(runtime.now);
  const req = await createLocalReq({ context: { ...SEED_CONTEXT, }, }, runtime.payload);

  await applySaleBoundaries(req, runtime.now, noStorefront);
  await refreshSalesScores(req, runtime.now, noStorefront);
}

/** One product that is not ready yet, and one that the shop sold and no longer sells. */
export async function seedHiddenProducts(runtime: SeedRuntime, catalog: SeedCatalog): Promise<void> {
  const statuses = [["kids-cotton-bandana-49732", "draft"], [demoProducts.safety, "retired"]] as const;

  for (const [slug, status] of statuses) {
    const product = requiredMapValue(catalog.productsBySlug, slug);

    if (product.status === status) continue;
    await runtime.payload.update({
      collection: "products",
      context: SEED_CONTEXT,
      data: { status, },
      id: product.id,
      overrideAccess: true,
      user: runtime.admin,
    });
  }
}
