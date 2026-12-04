import type { PayloadRequest, TaskConfig } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";

import {
  logCmsJobItemError,
  withCmsJob,
} from "../lib/job-logging";
import { lockOrderForUpdate } from "../lib/postgres-transaction";
import { releaseOrderStock } from "../modules/catalog/stock";

type OrderExpiryTaskContract = {
  input: Record<string, never>
  output: { expired: number }
};

async function expireOrder(req: PayloadRequest, id: number): Promise<boolean> {
  const started = await initTransaction(req);

  try {
    const order = await lockOrderForUpdate(req, id);

    if (
      !order
      || order.status !== "pending-payment"
      || order.stockReleasedAt !== null
      || order.paymentDeadline === null
      || Date.parse(order.paymentDeadline) > Date.now()
    ) {
      if (started) await commitTransaction(req);

      return false;
    }

    await releaseOrderStock(req, {
      actor: { id: null, type: "system", },
      orderId: id,
      reason: "order-expired",
    });
    const now = new Date().toISOString();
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
        nextAttemptAt: now,
        payload: { orderId: id, },
        status: "pending",
        type: "order.expired",
      },
      overrideAccess: true,
      req,
    });

    if (started) await commitTransaction(req);

    return true;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

export const orderExpiryTask: TaskConfig<OrderExpiryTaskContract> = {
  slug: "expirePendingOrders",
  schedule: [{ cron: "* * * * *", queue: "commerce-orders", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    "expirePendingOrders",
    async () => {
      const candidates = await req.payload.find({
        collection: "orders",
        depth: 0,
        limit: 50,
        overrideAccess: true,
        req,
        sort: "paymentDeadline",
        where: {
          and: [
            { status: { equals: "pending-payment", }, },
            { paymentDeadline: { less_than_equal: new Date().toISOString(), }, }
          ],
        },
      });
      let expired = 0;

      for (const candidate of candidates.docs) {
        try {
          if (await expireOrder(req, candidate.id)) expired += 1;
        } catch (error) {
          logCmsJobItemError(
            "expirePendingOrders",
            candidate.id,
            error,
            "CMS order expiry item failed",
          );
        }
      }

      return { output: { expired, }, };
    },
  ),
  inputSchema: [],
  outputSchema: [{ name: "expired", type: "number", required: true, }],
};
