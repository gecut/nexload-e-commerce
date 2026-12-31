import type { cmsOperations } from "@repo/contracts/cms";
import type { PayloadRequest } from "payload";

import { match, P } from "ts-pattern";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { stockOperationError } from "@/modules/catalog";
import { needsRefundDestination } from "@/modules/refunds";
import { ordersTakingReturns } from "@/modules/returns";
import { type CommercePolicy, readCommercePolicy } from "@/modules/settings";
import { staffActor } from "@/shared/lib";
import { withTransaction } from "@nexload-sdk/payload-hooks";

import type { Order } from "../../generated/payload-types";
import type { TransitionRefusal, TransitionTarget } from "./lifecycle.service";
import type { TransitionRequest } from "./transition.service";

import { toOrderSummary } from "./order.mapper";
import { hasVerifyingAttempt, orderSummaryContext } from "./summary-context.service";
import { applyOrderTransition, logOrderTransitioned } from "./transition.service";

type OrderHandlers = CMSOperationHandlers<typeof cmsOperations>["orders"];

type TransitionErrors = Parameters<OrderHandlers["transition"]>[0]["errors"];

function refusalError(errors: TransitionErrors, refusal: TransitionRefusal): Error {
  return match(refusal)
    .with("forbidden", () => errors.FORBIDDEN())
    .with(P.union("invalid-transition", "payment-in-progress", "policy", "tracking-required"), () => errors.CONFLICT())
    .exhaustive();
}

/**
 * Runs one order write in its own transaction and returns the customer summary of the written order.
 * `apply` throws to refuse; `log` runs after the commit; `toError` maps what the transaction threw.
 */
export async function writeOrderInTransaction<T extends { order: Order }>(
  req: PayloadRequest,
  policy: CommercePolicy,
  steps: { apply: () => Promise<T>; log: (result: T) => void; toError: (error: unknown) => unknown },
) {
  try {
    const { context, result } = await withTransaction(req, async () => {
      const written = await steps.apply();
      const { id } = written.order;

      return {
        context: orderSummaryContext(policy, {
          needsRefundDestination: await needsRefundDestination(req, id),
          takesReturns: (await ordersTakingReturns(req, policy.returns, [written.order])).has(id),
          verifying: await hasVerifyingAttempt(req, id),
        }),
        result: written,
      };
    });

    steps.log(result);

    return toOrderSummary(result.order, context);
  } catch (error) {
    throw steps.toError(error);
  }
}

/** Applies one transition in its own transaction and returns the customer summary of the result. */
export function runTransition(
  req: PayloadRequest,
  errors: TransitionErrors,
  policy: CommercePolicy,
  request: TransitionRequest,
) {
  return writeOrderInTransaction(req, policy, {
    async apply() {
      const result = await applyOrderTransition(req, request);

      if ("refused" in result) throw refusalError(errors, result.refused);

      return result;
    },
    log: (result) => logOrderTransitioned(request, result.from, result.openedRefund),
    toError: (error) => stockOperationError(errors, error),
  });
}

/** Applies one transition for the staff user of the request; a non-staff caller is refused. */
export async function runStaffTransition(
  req: PayloadRequest,
  orderId: string | number,
  to: TransitionTarget,
  input: { errors: TransitionErrors; reason?: string; trackingCode?: string },
) {
  const staff = staffActor(req.user);

  if (!staff) throw input.errors.FORBIDDEN();
  const order = await req.payload.findByID({
    collection: "orders",
    depth: 0,
    disableErrors: true,
    id: orderId,
    overrideAccess: false,
    req,
  });

  if (!order) throw input.errors.NOT_FOUND();

  return runTransition(req, input.errors, await readCommercePolicy(req), {
    ...staff,
    orderId: order.id,
    reason: input.reason,
    to,
    trackingCode: input.trackingCode,
  });
}
