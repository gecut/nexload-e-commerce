import type { PayloadRequest } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";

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
