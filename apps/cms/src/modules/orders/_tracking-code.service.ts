import type { PayloadRequest } from "payload";

import { orderEntity } from "@repo/schema/orders/order";
import { match, P } from "ts-pattern";

import { lockOrderForUpdate, writeCmsEvent } from "@/shared/lib";

import type { Order } from "../../generated/payload-types";
import type { staffActor } from "./transition.service";

export type TrackingCodeRefusal = "conflict" | "not-found";

/**
 * Sets or corrects the tracking code of a `processing` or `shipped` order in the caller's transaction.
 * A correction of a shipped order writes a `shipped` order event and no outbox row, so no second SMS is sent.
 */
export async function applyTrackingCode(
  req: PayloadRequest,
  request: { actor: NonNullable<ReturnType<typeof staffActor>>; orderId: number; trackingCode: string },
): Promise<{ correction: boolean; order: Order } | { refused: TrackingCodeRefusal }> {
  const locked = await lockOrderForUpdate(req, request.orderId);

  if (!locked) return { refused: "not-found", };
  const write = match(orderEntity.fields.status.schema.parse(locked.status))
    .with("processing", () => ({ correction: false, }))
    .with("shipped", () => ({ correction: true, }))
    .with(P.union("pending-payment", "paid", "delivered", "cancelled", "expired"), () => ({ refused: "conflict" as const, }))
    .exhaustive();

  if ("refused" in write) return write;
  const { correction, } = write;
  const order = await req.payload.update({
    collection: "orders",
    data: { trackingCode: request.trackingCode, },
    id: request.orderId,
    // `trackingCode` is locked for panel edits; the staff check of the caller is the authorization.
    overrideAccess: true,
    req,
  });

  if (correction) {
    await req.payload.create({
      collection: "order-events",
      data: {
        actorId: request.actor.actorId,
        actorName: request.actor.actorName,
        actorType: request.actor.actor.kind,
        metadata: { correction: true, trackingCode: request.trackingCode, },
        order: request.orderId,
        type: "shipped",
      },
      overrideAccess: true,
      req,
    });
  }

  return { correction, order, };
}

/** The milestone log of a tracking code write. Call it after the caller's transaction commits; the code is not logged. */
export function logTrackingCodeSet(orderId: number, correction: boolean): void {
  writeCmsEvent("success", { correction, event: "order.tracking-code.set", orderId, }, "Order tracking code set");
}
