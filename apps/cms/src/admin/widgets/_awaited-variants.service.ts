import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres/drizzle";

import { readPostgres } from "@/shared/lib";

/** `title` is the one of the model, `waiting` the number of customers. */
export type AwaitedVariant = { id: number; product: string; title: string; waiting: number };

/** The sold-out models that the most customers wait for. SQL knows no access rule: call it only for staff. */
export async function readAwaitedVariants(req: PayloadRequest, limit = 5): Promise<AwaitedVariant[]> {
  const rows = await readPostgres<{ id: number; product: string; title: string; waiting: string }>(req.payload, sql`
    SELECT variant.id, variant.title, product.title AS product, count(*) AS waiting
    FROM stock_alerts AS alert
    JOIN product_variants AS variant ON variant.id = alert.variant_id
    JOIN products AS product ON product.id = variant.product_id
    WHERE alert.status = 'waiting'
      AND coalesce(variant.stock_quantity, 0) = 0
    GROUP BY variant.id, variant.title, product.title
    ORDER BY count(*) DESC, variant.id
    LIMIT ${limit}
  `);

  return rows.map(({ waiting, ...names }) => ({ ...names, waiting: Number(waiting) }));
}
