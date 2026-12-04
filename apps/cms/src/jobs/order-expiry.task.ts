import type { PayloadRequest, TaskConfig } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";

import {
  logCmsJobItemError,
  withCmsJob,
} from "../lib/job-logging";
import { writeCmsEvent } from "../lib/logging";
import { lockOrderForUpdate } from "../lib/postgres-transaction";
import { applyOrderTransition, logOrderTransitioned } from "../modules/orders/order-transitions";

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

    const request = {
      actor: { kind: "system", },
      actorId: null,
      actorName: "سامانه",
      orderId: id,
      reason: "payment-deadline",
      to: "expired",
    } as const;
    const result = await applyOrderTransition(req, request);

    if (started) await commitTransaction(req);

    // A refusal (the lifecycle changed its rules for this order) is not an item error.
    if ("refused" in result) {
      // The order stays a candidate, so the job meets this refusal on every run.
      writeCmsEvent(
        "warn",
        { event: "order.expiry.refused", orderId: id, reason: result.refused, },
        "Order expiry refused by the lifecycle",
      );

      return false;
    }
    logOrderTransitioned(request, result.from);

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
