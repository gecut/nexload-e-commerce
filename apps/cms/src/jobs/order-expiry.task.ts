import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import type { PayloadRequest, TaskConfig } from "payload";

type OrderExpiryTaskContract = {
  input: Record<string, never>
  output: { expired: number }
};

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

function transactionFor(req: PayloadRequest) {
  const transactionId = req.transactionID;
  const transaction = transactionId
    ? req.payload.db.sessions?.[String(transactionId)]?.db
    : null;
  if (!transaction || typeof (transaction as { execute?: unknown }).execute !== "function") {
    throw new Error("PAYLOAD_TRANSACTION_UNAVAILABLE");
  }
  return transaction as {
    execute: (query: unknown) => Promise<{ rows: Array<{ id: number }> }>
  };
}

export const orderExpiryTask: TaskConfig<OrderExpiryTaskContract> = {
  slug: "expirePendingOrders",
  schedule: [{ cron: "* * * * *", queue: "commerce-orders", }],
  handler: async ({ req, }) => {
    const started = await initTransaction(req);
    try {
      const claimed = await transactionFor(req).execute(sql`
        SELECT id
        FROM orders
        WHERE status = 'pending-payment'
          AND payment_deadline <= now()
        ORDER BY payment_deadline
        FOR UPDATE SKIP LOCKED
        LIMIT 50
      `);

      for (const { id, } of claimed.rows) {
        const items = await req.payload.find({
          collection: "order-items",
          depth: 0,
          limit: 100,
          overrideAccess: true,
          req,
          where: { order: { equals: id, }, },
        });
        for (const item of items.docs) {
          if (!item.variant) continue;
          await transactionFor(req).execute(sql`
            UPDATE product_variants
            SET stock_quantity = stock_quantity + ${item.quantity}, updated_at = now()
            WHERE id = ${relationId(item.variant)}
          `);
        }
        await req.payload.update({
          collection: "orders",
          data: { status: "expired", },
          id,
          overrideAccess: true,
          req,
        });
        await req.payload.create({
          collection: "order-events",
          data: {
            actorName: "سامانه",
            actorType: "system",
            metadata: { reason: "payment-deadline", },
            order: id,
            type: "expired",
          },
          overrideAccess: true,
          req,
        });
        await req.payload.create({
          collection: "outbox-events",
          data: {
            aggregate: "order",
            aggregateId: String(id),
            nextAttemptAt: new Date().toISOString(),
            payload: { orderId: id, },
            status: "pending",
            type: "order.expired",
          },
          overrideAccess: true,
          req,
        });
      }

      if (started) await commitTransaction(req);
      return { output: { expired: claimed.rows.length, }, };
    } catch (error) {
      if (started) await killTransaction(req);
      throw error;
    }
  },
  inputSchema: [],
  outputSchema: [{ name: "expired", type: "number", required: true, }],
};
