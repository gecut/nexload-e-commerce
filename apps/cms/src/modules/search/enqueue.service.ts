import type { PayloadRequest } from "payload";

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
