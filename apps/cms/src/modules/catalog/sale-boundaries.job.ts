import type { PayloadRequest, TaskConfig } from "payload";

import { type SQL, sql } from "@payloadcms/db-postgres/drizzle";

import type { Revalidator } from "@nexload-sdk/payload-revalidate";

import { revalidator, saleBoundaryTags } from "@/modules/integration";
import { enqueueProductSearchSync } from "@/modules/search";
import { logCmsJobItemError, postgresTransaction, readPostgres, withCmsJob } from "@/shared/lib";
import { withTransaction } from "@nexload-sdk/payload-hooks";


const JOB = "applySaleBoundaries";

type SaleBoundariesTaskContract = {
  input: Record<string, never>
  output: { failed: number; synced: number }
};

/** The variants whose stored `sale_live` is not what the clock says. */
function crossedBoundary(now: Date): SQL {
  const time = sql`${now.toISOString()}::timestamptz`;

  return sql`coalesce(sale_live, false)
    <> coalesce(sale_price IS NOT NULL AND sale_from <= ${time} AND ${time} < sale_until, false)`;
}

/**
 * Corrects the flags of one product and enqueues its search sync, in one short transaction. It leaves `updated_at`
 * alone, because nobody edited the variant. A parallel run finds nothing left to correct and enqueues nothing.
 * The rows are locked in id order, as every change of several variants does, or it could deadlock with an order. The
 * lock is the one of an UPDATE: a stronger one would also wait for the order lines that only name the variant.
 */
async function applyToProduct(req: PayloadRequest, productId: number, now: Date): Promise<number> {
  return withTransaction(req, async () => {
    const { rows } = await postgresTransaction(req).execute<{ id: number }>(sql`
      WITH due AS (
        SELECT id FROM product_variants
        WHERE product_id = ${productId} AND ${crossedBoundary(now)}
        ORDER BY id
        FOR NO KEY UPDATE
      )
      UPDATE product_variants AS variant
      SET sale_live = NOT coalesce(variant.sale_live, false)
      FROM due
      WHERE variant.id = due.id
      RETURNING variant.id
    `);

    if (rows.length > 0) await enqueueProductSearchSync(req, productId);

    return rows.length;
  });
}

/**
 * Follows the clock over the start and the end of every sale: search documents and cached pages are written again
 * after it. `sale_live` is only the memory of this job; no price is read from it.
 */
export async function applySaleBoundaries(
  req: PayloadRequest,
  now: Date,
  revalidate: Pick<Revalidator, "enqueue">,
): Promise<SaleBoundariesTaskContract["output"]> {
  const products = await readPostgres<{ id: number }>(req.payload, sql`
    SELECT DISTINCT product_id AS id FROM product_variants WHERE ${crossedBoundary(now)} ORDER BY id
  `);
  const output = { failed: 0, synced: 0, };
  const changed: number[] = [];

  for (const { id } of products) {
    try {
      const synced = await applyToProduct(req, id, now);

      if (synced > 0) changed.push(id);
      output.synced += synced;
    } catch (error) {
      output.failed += 1;
      logCmsJobItemError(JOB, id, error, "CMS sale boundary item failed");
    }
  }
  // One message for the whole run. It never fails: a storefront that does not answer keeps its pages until their time ends.
  if (changed.length > 0) revalidate.enqueue(req, { tags: saleBoundaryTags(changed), });

  return output;
}

/** Follows the start and the end of every sale window. `synced` counts the variants whose sale started or ended. */
export const saleBoundariesJob: TaskConfig<SaleBoundariesTaskContract> = {
  slug: JOB,
  schedule: [{ cron: "* * * * *", queue: "commerce-catalog", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    JOB,
    async () => ({ output: await applySaleBoundaries(req, new Date(), revalidator), }),
  ),
  inputSchema: [],
  outputSchema: [
    { name: "failed", type: "number", required: true, },
    { name: "synced", type: "number", required: true, }
  ],
};
