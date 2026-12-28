import { type SQL, sql } from "@payloadcms/db-postgres/drizzle";

import { startOfTehranDay } from "@/shared/lib";

/**
 * What counts as sold lately, for the order «پرفروش‌ترین» of the shop and the best sellers of the panel: the items of
 * the paid orders of the last 30 days in Tehran, today included. The `FROM` and `WHERE` of a query, with the names
 * `item` and `orders`.
 */
export function recentlySoldItems(now: Date): SQL {
  const last30Days = startOfTehranDay(now, 29).toISOString();
  const tomorrow = startOfTehranDay(now, -1).toISOString();

  return sql`
    FROM order_items AS item
    JOIN orders ON orders.id = item.order_id
    WHERE orders.status IN ('paid', 'processing', 'shipped', 'delivered')
      AND orders.created_at >= ${last30Days} AND orders.created_at < ${tomorrow}
  `;
}
