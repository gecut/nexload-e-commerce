import type { PayloadRequest, TaskConfig } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match, P } from "ts-pattern";

import { hasPaidInvoice, invoiceRefOf, lockCustomOrderForUpdate, logCmsJobItemError, withCmsJob, writeCmsEvent } from "@/shared/lib";

import type { CustomOrderRefusal } from "./lifecycle.service";

import { applyCustomOrderTransition, type CustomOrderTransitionRequest, logCustomOrderTransitioned } from "./transition.service";

type CustomOrderExpiryTaskContract = {
  input: Record<string, never>
  output: { expired: number }
};

/**
 * The custom order stays a candidate, so the job meets a refusal on every run. A running verification is a normal
 * wait, not a warning: the custom order expires once it ends without a capture.
 */
function logExpiryRefusal(customOrderId: number, refusal: CustomOrderRefusal): void {
  match(refusal)
    .with("payment-in-progress", () => undefined)
    .with(P.union("invalid-transition", "forbidden", "tracking-required", "reason-required"), (reason) => {
      writeCmsEvent(
        "warn",
        { customOrderId, event: "custom-order.expiry.refused", reason, },
        "Custom-order expiry refused by the lifecycle",
      );
    })
    .exhaustive();
}

/** Expires one custom order whose deposit deadline passed; false when it is no longer due or the lifecycle refuses. */
export async function expireCustomOrder(req: PayloadRequest, id: number): Promise<boolean> {
  const started = await initTransaction(req);

  try {
    const locked = await lockCustomOrderForUpdate(req, id);

    if (
      !locked
      || locked.status !== "awaiting-deposit"
      || Date.parse(locked.depositDeadline) > Date.now()
      // The SDK marked the deposit invoice paid and the `onInvoicePaid` handler has not moved the order yet.
      || await hasPaidInvoice(req, [invoiceRefOf({ customOrderId: id, purpose: "deposit", targetType: "custom-order", })])
    ) {
      if (started) await commitTransaction(req);

      return false;
    }
    const request: CustomOrderTransitionRequest = {
      actor: { kind: "system", },
      actorId: null,
      actorName: "سامانه",
      customOrderId: id,
      metadata: { reason: "deposit-deadline", },
      to: "expired",
    };
    const result = await applyCustomOrderTransition(req, request);

    if (started) await commitTransaction(req);

    // A refusal is not an item error.
    if ("refused" in result) {
      logExpiryRefusal(id, result.refused);

      return false;
    }
    logCustomOrderTransitioned(request, result);

    return true;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

export const customOrderExpiryJob: TaskConfig<CustomOrderExpiryTaskContract> = {
  slug: "expireCustomOrderDeposits",
  schedule: [{ cron: "* * * * *", queue: "commerce-orders", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    "expireCustomOrderDeposits",
    async () => {
      const candidates = await req.payload.find({
        collection: "custom-orders",
        depth: 0,
        limit: 50,
        overrideAccess: true,
        req,
        sort: "depositDeadline",
        where: {
          and: [
            { status: { equals: "awaiting-deposit", }, },
            { depositDeadline: { less_than_equal: new Date().toISOString(), }, }
          ],
        },
      });
      let expired = 0;

      for (const candidate of candidates.docs) {
        try {
          if (await expireCustomOrder(req, candidate.id)) expired += 1;
        } catch (error) {
          logCmsJobItemError(
            "expireCustomOrderDeposits",
            candidate.id,
            error,
            "CMS custom-order expiry item failed",
          );
        }
      }

      return { output: { expired, }, };
    },
  ),
  inputSchema: [],
  outputSchema: [{ name: "expired", type: "number", required: true, }],
};
