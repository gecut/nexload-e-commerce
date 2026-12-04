import type { PayloadRequest, TaskConfig } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";

import {
  logCmsJobItemError,
  withCmsJob,
} from "../lib/job-logging";
import { lockOrderForUpdate } from "../lib/postgres-transaction";
import { applyOrderTransition } from "../modules/orders/order-transitions";

type OrderExpiryTaskContract = {
  input: Record<string, never>
  output: { expired: number }
};

export async function expireOrder(req: PayloadRequest, id: number): Promise<boolean> {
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

    const result = await applyOrderTransition(req, {
      actor: { kind: "system", },
      actorId: null,
      actorName: "سامانه",
      orderId: id,
      reason: "payment-deadline",
      to: "expired",
    });

    if (started) await commitTransaction(req);

    // A refusal (the lifecycle changed its rules for this order) is not an item error.
    return !("refused" in result);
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
