import type { ReturnOptions } from "@repo/contracts/cms";
import type { ReturnReason } from "@repo/schema/returns/labels";

import { match, P } from "ts-pattern";

import type { CommercePolicy } from "@/modules/settings";

import { endOfTehranDay, startOfTehranDay } from "@/shared/lib";

import type { Order } from "../../generated/payload-types";

export type ReturnPolicy = CommercePolicy["returns"];

/** What the window of an order depends on. */
export type ReturnOrder = Pick<Order, "deliveredAt" | "shippedAt" | "status">;

/** One order line; `requestedQuantity` counts the units in requests that are not rejected. */
export type ReturnLine = {
  id: number;
  /** Whether its product stands in a category that the shop does not take back. */
  isExcluded: boolean;
  orderedQuantity: number;
  requestedQuantity: number;
};

type LineEligibility = Pick<ReturnOptions["items"][number], "refusal" | "returnableQuantity"> & { id: number };

export type ReturnEligibility = {
  /** The last moment for a request; null while the window has not started. */
  deadline: Date | null;
  lines: LineEligibility[];
  refusal: ReturnOptions["refusal"];
};

/** When the window of the order started, or null while the order is not that far or was closed. */
function windowStart({ deliveredAt, shippedAt, status }: ReturnOrder, startsAt: ReturnPolicy["windowStartsAt"]): string | null {
  return match({ startsAt, status })
    .with({ startsAt: "delivered", status: "delivered" }, () => deliveredAt ?? null)
    .with({ startsAt: "shipped", status: P.union("shipped", "delivered") }, () => shippedAt ?? null)
    .with({ startsAt: "delivered", status: "shipped" }, () => null)
    .with({ status: P.union("pending-payment", "paid", "processing", "cancelled", "expired", P.nullish) }, () => null)
    .exhaustive();
}

/** Whether the shop, the state of the order and the clock leave room for a request; the lines are not looked at. */
export function returnWindow(
  { now, order, policy }: { now: Date; order: ReturnOrder; policy: ReturnPolicy },
): Pick<ReturnEligibility, "deadline" | "refusal"> {
  const start = windowStart(order, policy.windowStartsAt);
  // The customer has the whole last day, on the Tehran clock.
  const deadline = start === null ? null : endOfTehranDay(startOfTehranDay(new Date(start), -policy.windowDays));

  // Staff can save an empty list of reasons, and a form without one could not be sent.
  if (!policy.enabled || policy.acceptedReasons.length === 0) return { deadline, refusal: "disabled" };
  if (deadline === null) return { deadline, refusal: "not-started" };

  return { deadline, refusal: now > deadline ? "window-ended" : null };
}

function lineEligibility({ id, isExcluded, orderedQuantity, requestedQuantity }: ReturnLine): LineEligibility {
  if (isExcluded) return { id, refusal: "excluded-category", returnableQuantity: 0 };
  const returnableQuantity = Math.max(0, orderedQuantity - requestedQuantity);

  return { id, refusal: returnableQuantity === 0 ? "already-requested" : null, returnableQuantity };
}

/**
 * The one rule for what a customer can send back: the form, the button on the order and the request itself all ask it.
 * It reads nothing. The request asks it again under the lock of the order.
 */
export function returnEligibility(
  { lines, ...input }: { lines: ReturnLine[]; now: Date; order: ReturnOrder; policy: ReturnPolicy },
): ReturnEligibility {
  const { deadline, refusal } = returnWindow(input);
  const checked = lines.map(lineEligibility);
  const isNothingLeft = checked.every(({ returnableQuantity }) => returnableQuantity === 0);

  return { deadline, lines: checked, refusal: refusal ?? (isNothingLeft ? "nothing-returnable" : null) };
}

/** Whether the shop takes this request now. */
export function acceptsReturnRequest(
  eligibility: ReturnEligibility,
  policy: ReturnPolicy,
  request: { orderItemId: number; quantity: number; reason: ReturnReason },
): boolean {
  const line = eligibility.lines.find(({ id }) => id === request.orderItemId);

  return eligibility.refusal === null
    && policy.acceptedReasons.includes(request.reason)
    && line !== undefined
    && request.quantity <= line.returnableQuantity;
}
