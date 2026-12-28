import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres/drizzle";

import { recentlySoldItems } from "@/modules/catalog";
import { readPostgres } from "@/shared/lib";

/** `title` is the one of the model. */
export type BestSeller = { product: string; quantity: number; title: string; variantId: string };

/**
 * The models with the most pieces in the paid orders of the last 30 days in Tehran. SQL knows no access rule: call it
 * only for an admin.
 *
 * It groups by the model that the order stored, so a model that was deleted since then still counts. The names are
 * the ones of its newest order.
 */
export async function readBestSellers(req: PayloadRequest, now = new Date(), limit = 5): Promise<BestSeller[]> {
  const rows = await readPostgres<Record<keyof BestSeller, string>>(req.payload, sql`
    SELECT
      item.product_snapshot_variant_id AS "variantId",
      sum(item.quantity) AS quantity,
      (array_agg(item.product_snapshot_title ORDER BY orders.created_at DESC, item.id DESC))[1] AS product,
      (array_agg(item.product_snapshot_variant_title ORDER BY orders.created_at DESC, item.id DESC))[1] AS title
    ${recentlySoldItems(now)}
    GROUP BY item.product_snapshot_variant_id
    ORDER BY sum(item.quantity) DESC, item.product_snapshot_variant_id
    LIMIT ${limit}
  `);

  return rows.map(({ quantity, ...names }) => ({ ...names, quantity: Number(quantity) }));
}
