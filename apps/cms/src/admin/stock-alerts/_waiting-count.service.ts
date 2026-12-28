import type { Payload } from "payload";

import { sql } from "@payloadcms/db-postgres/drizzle";
import { cache } from "react";

import { readPostgres } from "@/shared/lib";

/** How many customers want to hear when this model is back. */
export async function countWaitingCustomers(payload: Payload, variantId: number): Promise<number> {
  const { totalDocs } = await payload.count({
    collection: "stock-alerts",
    // Deliberate overrideAccess exception: the caller checks the role, and all staff may read this number.
    overrideAccess: true,
    where: { and: [{ variant: { equals: variantId } }, { status: { equals: "waiting" } }] },
  });

  return totalDocs;
}

/**
 * The same number for every model somebody waits for, by the id of the model. All rows of a list share one read per page
 * load. SQL knows no access rule, and the cell of a list gets no user: all staff may read these numbers.
 */
export const readWaitingCounts = cache(async (payload: Payload): Promise<Map<number, number>> => {
  const rows = await readPostgres<{ id: number; waiting: string }>(payload, sql`
    SELECT variant_id AS id, count(*) AS waiting
    FROM stock_alerts
    WHERE status = 'waiting'
    GROUP BY variant_id
  `);

  return new Map(rows.map(({ id, waiting }) => [id, Number(waiting)]));
});
