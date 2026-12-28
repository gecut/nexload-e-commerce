import type { OrderReturn as OrderReturnProjection } from "@repo/contracts/cms";
import type { PayloadRequest } from "payload";

import { relationId } from "@/shared/lib";

import type { OrderItem } from "../../generated/payload-types";

import { toOrderReturn } from "./order-return.mapper";

/** The requests of one order, newest first, for its customer. The caller proves who owns the order and gives its lines. */
export async function customerOrderReturns(
  req: PayloadRequest,
  orderId: number,
  items: OrderItem[],
): Promise<OrderReturnProjection[]> {
  const { docs } = await req.payload.find({
    collection: "order-returns",
    depth: 0,
    // Deliberate overrideAccess exception: nobody may read the rows of the photos, and a request names them by id.
    overrideAccess: true,
    pagination: false,
    req,
    sort: ["-createdAt", "-id"],
    where: { order: { equals: orderId, }, },
  });

  return docs.flatMap((row) => {
    const item = items.find(({ id }) => id === relationId(row.orderItem));

    return item ? [toOrderReturn(row, item)] : [];
  });
}
