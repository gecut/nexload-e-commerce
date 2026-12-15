import type { PayloadRequest, TaskConfig } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match, P } from "ts-pattern";

import { hasPaidInvoice, invoiceRefOf, lockOrderForUpdate, logCmsJobItemError, withCmsJob, writeCmsEvent } from "@/shared/lib";

import type { TransitionRefusal } from "./lifecycle.service";

import { applyOrderTransition, logOrderTransitioned } from "./transition.service";

type OrderExpiryTaskContract = {
  input: Record<string, never>
  output: { expired: number }
};

/**
 * The order stays a candidate, so the job meets a refusal on every run. A running
 * verification is a normal wait, not a warning: the order expires once it ends.
 */
function logExpiryRefusal(orderId: number, refusal: TransitionRefusal): void {
  match(refusal)
    .with("payment-in-progress", () => undefined)
    .with(P.union("invalid-transition", "forbidden", "policy", "tracking-required"), (reason) => {
      writeCmsEvent(
        "warn",
        { event: "order.expiry.refused", orderId, reason, },
        "Order expiry refused by the lifecycle",
      );
    })
    .exhaustive();
}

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
      // The SDK marked the invoice paid and the `onInvoicePaid` handler has not moved the order yet: it is paid, not late.
      || await hasPaidInvoice(req, [invoiceRefOf({ orderId: id, purpose: "full", targetType: "order", })])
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

    // A refusal is not an item error.
    if ("refused" in result) {
      logExpiryRefusal(id, result.refused);

      return false;
    }
    logOrderTransitioned(request, result.from);

    return true;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

export const orderExpiryJob: TaskConfig<OrderExpiryTaskContract> = {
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
