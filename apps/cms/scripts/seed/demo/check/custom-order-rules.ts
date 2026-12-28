import { sql } from "@payloadcms/db-postgres";

import type { ShopRule } from "./rule";

/** The totals, dates and events of the hats made to order. */
export const customOrderRules: readonly ShopRule[] = [
  {
    broken: sql`
      SELECT custom.id FROM custom_orders AS custom
      LEFT JOIN LATERAL (
        SELECT sum((color ->> 'lineTotal')::numeric) AS total, sum((color ->> 'quantity')::numeric) AS quantity
        FROM jsonb_array_elements(custom.configuration_snapshot -> 'colors') AS color
      ) AS lines ON true
      LEFT JOIN LATERAL (
        SELECT coalesce(sum(amount), 0) AS total FROM custom_order_adjustments WHERE custom_order_id = custom.id
      ) AS changes ON true
      WHERE lines.total <> custom.goods_total OR lines.quantity <> custom.total_quantity
        OR custom.order_total <> custom.goods_total + custom.tax_added_to_total
        OR custom.adjustment_total <> changes.total`,
    rule: "the total of a custom order is the sum of its colours, its tax and its changes",
  },
  {
    broken: sql`
      SELECT custom.id FROM custom_orders AS custom
      LEFT JOIN LATERAL (
        SELECT to_status::text AS status FROM custom_order_events
        WHERE custom_order_id = custom.id AND to_status IS NOT NULL ORDER BY id DESC LIMIT 1
      ) AS last ON true
      WHERE last.status IS DISTINCT FROM custom.status::text
        OR (custom.shipped_at IS NOT NULL) <> (custom.status IN ('shipped', 'delivered'))
        OR (custom.delivered_at IS NOT NULL) <> (custom.status = 'delivered')
        OR (custom.cancelled_at IS NOT NULL) <> (custom.status = 'cancelled')`,
    rule: "a custom order has the dates and the last event of its status",
  },
  {
    broken: sql`
      SELECT id FROM (
        SELECT custom_order_id AS id, created_at, from_status::text AS from_status,
          lag(created_at) OVER (PARTITION BY custom_order_id ORDER BY id) AS before
        FROM custom_order_events
      ) AS event WHERE created_at < before`,
    rule: "the events of a custom order follow each other in time",
  },
  {
    broken: sql`
      SELECT custom.id FROM custom_orders AS custom
      LEFT JOIN custom_order_files AS file ON file.custom_order_id = custom.id AND file.active
      GROUP BY custom.id
      HAVING count(file.id) <> jsonb_array_length(custom.configuration_snapshot -> 'placements')`,
    rule: "every place on the hat has its artwork",
  },
];
