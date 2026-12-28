import type { PayloadRequest } from "payload";

import { lockOrderForUpdate, relationId, writeCmsEvent } from "@/shared/lib";

import type { OrderReturn } from "../../generated/payload-types";

import { toOrderReturn } from "./order-return.mapper";

type NotFoundErrors = { NOT_FOUND: () => Error };

/** One request with its photos, or null. The operations of this module decide who may see it. */
export function findReturn(req: PayloadRequest, returnId: number | string): Promise<OrderReturn | null> {
  return req.payload.findByID({
    collection: "order-returns",
    depth: 0,
    disableErrors: true,
    id: returnId,
    // Deliberate overrideAccess exception: nobody may read the rows of the photos, and a request names them by id.
    overrideAccess: true,
    req,
  });
}

/** The request as its customer and the staff read it, with the line that it names. */
export async function returnProjection(req: PayloadRequest, row: OrderReturn) {
  const item = await req.payload.findByID({
    collection: "order-items",
    depth: 0,
    id: relationId(row.orderItem),
    // Deliberate overrideAccess exception: the caller checked who may see the request, and its line belongs to it.
    overrideAccess: true,
    req,
  });

  return toOrderReturn(row, item);
}

/**
 * Locks the order of the request and reads the request again. Every write of a request holds this lock first, so the
 * order stands for all its requests, and a refund can follow in the lock order that everybody uses.
 */
export async function lockReturn(
  req: PayloadRequest,
  errors: NotFoundErrors,
  returnId: number | string,
): Promise<{ orderId: number; row: OrderReturn }> {
  const found = await findReturn(req, returnId);

  if (!found) throw errors.NOT_FOUND();
  const orderId = relationId(found.order);

  if (!await lockOrderForUpdate(req, orderId)) throw errors.NOT_FOUND();
  const row = await findReturn(req, returnId);

  if (!row) throw errors.NOT_FOUND();

  return { orderId, row };
}

type ReturnEvent =
  | { payload: { orderId: number; returnId: number }; type: "return.requested" }
  | { payload: { orderId: number; returnId: number; status: "approved" | "rejected" }; type: "return.decided" };

/** Writes the message about a request in its transaction, so that it is sent exactly when the write is kept. */
export async function queueReturnEvent(req: PayloadRequest, { payload, type }: ReturnEvent): Promise<void> {
  await req.payload.create({
    collection: "outbox-events",
    data: {
      aggregate: "order-return",
      aggregateId: String(payload.returnId),
      nextAttemptAt: new Date().toISOString(),
      payload,
      status: "pending",
      type,
    },
    // Deliberate overrideAccess exception: the operation checked its actor, and neither may write to the outbox by hand.
    overrideAccess: true,
    req,
  });
}

const MILESTONE_MESSAGES = {
  approved: "Return request approved",
  closed: "Return request closed",
  rejected: "Return request rejected",
  requested: "Return requested",
} as const;

/** Logs a step of a request; call it after the transaction that wrote it commits. */
export function logReturnMilestone(stage: keyof typeof MILESTONE_MESSAGES, ids: { orderId: number; returnId: number }): void {
  writeCmsEvent("success", { event: `order.return.${stage}`, ...ids, }, MILESTONE_MESSAGES[stage]);
}
