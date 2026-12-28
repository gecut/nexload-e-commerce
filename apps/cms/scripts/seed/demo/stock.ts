import { sql } from "@payloadcms/db-postgres";

import type { SeedCatalog } from "../catalog";
import type { SeedRuntime } from "../seed-helpers";
import type { SourceProduct } from "../source-data";

import { requiredMapValue } from "../seed-helpers";
import { demoProducts } from "./order-scenarios";

/**
 * What the shop had of these products before the first order. The orders sell the first ones out and leave a few of the
 * others; every other product starts with the stock of the catalog.
 */
const openingBySlug: Readonly<Record<string, readonly number[]>> = {
  [demoProducts.bow]: [4, 4, 3],
  [demoProducts.sportFleece]: [32, 5, 31],
  [demoProducts.blackFur]: [14],
  [demoProducts.beret]: [6, 5, 40],
  [demoProducts.headband]: [4, 65, 65],
};

/** The opening stock of each variant of a seeded product, by SKU. */
export function openingStock(products: readonly SourceProduct[], catalog: Pick<SeedCatalog, "variantsByProductSlug">): Map<string, number> {
  const stock = new Map<string, number>();

  for (const source of products) {
    const variants = requiredMapValue(catalog.variantsByProductSlug, source.slug);

    for (const [index, { sku }] of variants.entries()) {
      const share = Math.floor(source.stock / variants.length) + (index === 0 ? source.stock % variants.length : 0);

      stock.set(sku, openingBySlug[source.slug]?.[index] ?? share);
    }
  }

  return stock;
}

/**
 * Sets the stock to the opening stock without what the stored orders hold. Before the first order that is the opening
 * stock; on a later run it brings back what somebody changed by hand, and the orders placed since then still count.
 */
export async function seedStock(runtime: SeedRuntime, opening: ReadonlyMap<string, number>): Promise<void> {
  for (const [sku, quantity] of opening) {
    await runtime.payload.db.drizzle.execute(sql`
      UPDATE product_variants AS variant
      SET stock_quantity = held.stock
      FROM (
        SELECT greatest(0, ${quantity}::int - coalesce(sum(item.quantity), 0)) AS stock
        FROM order_items AS item
        JOIN orders ON orders.id = item.order_id
        JOIN product_variants AS sold ON sold.id = item.variant_id
        WHERE sold.sku = ${sku} AND orders.stock_released_at IS NULL
      ) AS held
      WHERE variant.sku = ${sku} AND variant.stock_quantity <> held.stock
    `);
  }
}
