import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";

import { productRelationTags, revalidator } from "@/modules/integration";
import { enqueueProductSearchSync } from "@/modules/search";
import { readCommercePolicy } from "@/modules/settings";
import { postgresTransaction } from "@/shared/lib";
import { runAfterCommit } from "@nexload-sdk/payload-hooks";

import { StockError } from "./stock.errors";

/**
 * The only module that changes `product_variants.stock_quantity`. Every change
 * runs in the caller's transaction as one conditional statement, so parallel
 * decrements can never drive stock below zero. A transaction that changes
 * several variants takes them in id order, or two of them could deadlock.
 */

export type StockReason = "order-placed" | "order-cancelled" | "order-expired" | "refund-restock" | "return" | "manual-count" | "correction";

export type StockActor = { type: "customer" | "staff" | "service" | "system"; id: string | null };

type ReleaseReason = Extract<StockReason, "order-cancelled" | "order-expired" | "refund-restock" | "return">;

/** Cache tags of the storefront pages that show a product's stock. */
export function stockChangeTags(productId: number): string[] {
  return productRelationTags({ product: productId, });
}

function revalidateProductAfterCommit(req: PayloadRequest, productId: number): void {
  // Same opt-out as the revalidation hooks: seeds and tests write without a storefront.
  if (req.context.skipRevalidate === true) return;
  runAfterCommit(
    req,
    `stock-tags:${productId}`,
    () => revalidator.send({ tags: stockChangeTags(productId), }),
  );
}

/**
 * Queues the alert of the admins when a sale takes the stock from above the alert level to it or below. The sales after
 * that queue nothing, and neither does a number that staff type into the form of the model: they know it already.
 */
async function queueLowStockAlert(
  req: PayloadRequest,
  { delta, quantity, variantId, }: { delta: number; quantity: number; variantId: number },
): Promise<void> {
  if (delta > 0) return;
  const { inventory: { lowStockThreshold, }, } = await readCommercePolicy(req);

  if (quantity > lowStockThreshold || quantity - delta <= lowStockThreshold) return;
  await req.payload.create({
    collection: "outbox-events",
    data: {
      aggregate: "product-variant",
      aggregateId: String(variantId),
      nextAttemptAt: new Date().toISOString(),
      payload: { quantity, variantId, },
      status: "pending",
      type: "inventory.low-stock",
    },
    // System write: the customer who places the order cannot create outbox rows.
    overrideAccess: true,
    req,
  });
}

/** Runs in the caller's transaction. Throws StockError("INSUFFICIENT_STOCK") when a negative delta cannot be applied. */
export async function adjustStock(
  req: PayloadRequest,
  input: { actor: StockActor; delta: number; orderId?: number; reason: StockReason; variantId: number },
): Promise<void> {
  const { delta, variantId, } = input;

  if (delta === 0) throw new RangeError("STOCK_DELTA_ZERO");
  const result = await postgresTransaction(req).execute<{ id: number; product_id: number; stock_quantity: number | string }>(delta < 0
    ? sql`
      UPDATE product_variants
      SET stock_quantity = stock_quantity + ${delta}, updated_at = now()
      WHERE id = ${variantId}
        AND active = true
        AND stock_quantity + ${delta} >= 0
      RETURNING id, product_id, stock_quantity
    `
    : sql`
      UPDATE product_variants
      SET stock_quantity = stock_quantity + ${delta}, updated_at = now()
      WHERE id = ${variantId}
      RETURNING id, product_id, stock_quantity
    `);
  const row = result.rows[0];

  if (!row) {
    // A restock of a deleted variant has nothing to restore.
    if (delta > 0) return;
    throw new StockError("INSUFFICIENT_STOCK");
  }
  // The search filters by stock, and this write passes no hook of the collection.
  await enqueueProductSearchSync(req, row.product_id);
  await queueLowStockAlert(req, { delta, quantity: Number(row.stock_quantity), variantId, });
  revalidateProductAfterCommit(req, row.product_id);
}

/** Adds every order item quantity back and sets orders.stock_released_at. Throws StockError("STOCK_ALREADY_RELEASED") when it is already set. */
export async function releaseOrderStock(
  req: PayloadRequest,
  input: { actor: StockActor; orderId: number; reason: ReleaseReason },
): Promise<void> {
  const database = postgresTransaction(req);
  const released = await database.execute<{ id: number }>(sql`
    UPDATE orders
    SET stock_released_at = now(), updated_at = now()
    WHERE id = ${input.orderId}
      AND stock_released_at IS NULL
    RETURNING id
  `);

  if (released.rows.length !== 1) throw new StockError("STOCK_ALREADY_RELEASED");
  const items = await database.execute<{ quantity: number | string; variant_id: number }>(sql`
    SELECT variant_id, quantity
    FROM order_items
    WHERE order_id = ${input.orderId}
      AND variant_id IS NOT NULL
    ORDER BY variant_id
  `);

  for (const item of items.rows) {
    await adjustStock(req, {
      actor: input.actor,
      delta: Number(item.quantity),
      orderId: input.orderId,
      reason: input.reason,
      variantId: item.variant_id,
    });
  }
}
