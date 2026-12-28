import type { PayloadRequest } from "payload";

/**
 * When the order was paid; null for an order that is not. The history of the order says it, not its payment: money that
 * came late or with a wrong amount is booked on the payment too, and goes back without making the order a paid one.
 * The caller proves who may read the order.
 */
export async function orderPaidAt(req: PayloadRequest, orderId: number): Promise<null | string> {
  const { docs } = await req.payload.find({
    collection: "order-events",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    select: { createdAt: true, },
    where: { and: [{ order: { equals: orderId, }, }, { type: { equals: "paid", }, }], },
  });

  return docs[0]?.createdAt ?? null;
}
