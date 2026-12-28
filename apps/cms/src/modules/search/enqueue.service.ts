import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import { postgresTransaction } from "@/shared/lib";

/**
 * Adds a `search.product.sync` outbox row. It joins the caller's transaction
 * through `req`: a rollback removes the row with the catalog write.
 */
export async function enqueueProductSearchSync(req: PayloadRequest, productId: number): Promise<void> {
  await req.payload.create({
    collection: "outbox-events",
    data: {
      aggregate: "product",
      aggregateId: String(productId),
      nextAttemptAt: new Date().toISOString(),
      payload: { productId, },
      status: "pending",
      type: "search.product.sync",
    },
    // System write: staff who are not admins edit products and cannot create outbox rows.
    overrideAccess: true,
    req,
  });
}

/**
 * One `search.product.sync` row per product, in one statement: the caller holds locks on many rows that checkout
 * may be waiting for. Runs in the caller's transaction.
 */
export async function enqueueProductSearchSyncs(req: PayloadRequest, productIds: number[]): Promise<void> {
  if (productIds.length === 0) return;
  const rows = productIds.map((productId) => sql`(
    'search.product.sync', 'product', ${String(productId)}, ${JSON.stringify({ productId, })}::jsonb, 'pending', now()
  )`);

  await postgresTransaction(req).execute(sql`
    INSERT INTO outbox_events (type, aggregate, aggregate_id, payload, status, next_attempt_at)
    VALUES ${sql.join(rows, sql`, `)}
  `);
}

/** Adds a `search.catalog.rebuild` outbox row in the caller's transaction. */
export async function enqueueCatalogSearchRebuild(req: PayloadRequest): Promise<void> {
  await req.payload.create({
    collection: "outbox-events",
    data: {
      aggregate: "catalog",
      aggregateId: "catalog",
      nextAttemptAt: new Date().toISOString(),
      payload: {},
      status: "pending",
      type: "search.catalog.rebuild",
    },
    // System write: see enqueueProductSearchSync.
    overrideAccess: true,
    req,
  });
}

/**
 * Adds one `search.catalog.rebuild` row unless a retryable one (fewer than
 * `maxAttempts` attempts) already exists. Opens and commits its own
 * transaction: it runs after a failed batch, whose work was already rolled back.
 */
export async function enqueueRecoveryCatalogRebuild(req: PayloadRequest, maxAttempts: number): Promise<boolean> {
  const started = await initTransaction(req);

  try {
    const { totalDocs } = await req.payload.count({
      collection: "outbox-events",
      overrideAccess: true,
      req,
      where: {
        attempts: { less_than: maxAttempts, },
        status: { in: ["pending", "processing", "failed"], },
        type: { equals: "search.catalog.rebuild", },
      },
    });

    if (totalDocs === 0) await enqueueCatalogSearchRebuild(req);
    if (started) await commitTransaction(req);

    return totalDocs === 0;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}
