import type { PayloadRequest, TaskConfig } from "payload";

import { sql } from "@payloadcms/db-postgres/drizzle";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import { revalidator, salesScoreTags } from "@/modules/integration";
import { enqueueProductSearchSyncs } from "@/modules/search";
import { postgresTransaction, withCmsJob } from "@/shared/lib";

import { type CatalogRevalidator, refreshStorefrontCatalog } from "./_storefront-refresh.service";
import { recentlySoldItems } from "./recent-sales.service";

const JOB = "refreshSalesScores";

type SalesScoreTaskContract = {
  input: Record<string, never>
  output: { synced: number }
};

/**
 * Writes the units that each product sold in the last 30 days, only where the number changed. It leaves `updated_at`
 * alone, because nobody edited the product. The rows are locked in id order, as checkout locks them.
 */
export async function refreshSalesScores(
  req: PayloadRequest,
  now: Date,
  revalidate: CatalogRevalidator,
): Promise<SalesScoreTaskContract["output"]> {
  const started = await initTransaction(req);
  let changed: number[];

  try {
    const { rows } = await postgresTransaction(req).execute<{ id: number }>(sql`
      WITH sold AS (
        SELECT item.product_id, sum(item.quantity) AS quantity
        ${recentlySoldItems(now)} AND item.product_id IS NOT NULL
        GROUP BY item.product_id
      ), changed AS (
        SELECT product.id, coalesce(sold.quantity, 0) AS quantity
        FROM products AS product
        LEFT JOIN sold ON sold.product_id = product.id
        WHERE product.sales_score <> coalesce(sold.quantity, 0)
        ORDER BY product.id
        FOR UPDATE OF product
      )
      UPDATE products
      SET sales_score = changed.quantity
      FROM changed
      WHERE products.id = changed.id
      RETURNING products.id
    `);

    changed = rows.map(({ id }) => id);
    await enqueueProductSearchSyncs(req, changed);
    if (started) await commitTransaction(req);
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
  if (changed.length > 0) await refreshStorefrontCatalog(revalidate, salesScoreTags());

  return { synced: changed.length, };
}

/** Counts what each product sold lately, for the order «پرفروش‌ترین». `synced` counts the products whose number changed. */
export const salesScoreJob: TaskConfig<SalesScoreTaskContract> = {
  slug: JOB,
  schedule: [{ cron: "0 * * * *", queue: "commerce-catalog", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    JOB,
    async () => ({ output: await refreshSalesScores(req, new Date(), revalidator), }),
  ),
  inputSchema: [],
  outputSchema: [{ name: "synced", type: "number", required: true, }],
};
