import type { OrderReturn as OrderReturnProjection } from "@repo/contracts/cms";

import { orderItemEntity } from "@repo/schema/orders/order-item";

import { relationId } from "@/shared/lib";

import type { OrderItem, OrderReturn } from "../../generated/payload-types";

/** The order line of a request, with the names the order recorded. */
export function orderLineNames(item: Pick<OrderItem, "id" | "productSnapshot">): OrderReturnProjection["item"] {
  const { title, variantTitle } = orderItemEntity.fields.productSnapshot.schema.parse(item.productSnapshot);

  return { id: item.id, title, variantTitle, };
}

/** One request as its customer and the staff read it; `item` is the order line that the request names. */
export function toOrderReturn(
  row: OrderReturn,
  item: Pick<OrderItem, "id" | "productSnapshot">,
): OrderReturnProjection {
  return {
    closedAt: row.closedAt ?? null,
    createdAt: row.createdAt,
    decidedAt: row.decidedAt ?? null,
    description: row.description,
    id: row.id,
    item: orderLineNames(item),
    outcome: row.outcome ?? null,
    // The join lists the newest first; the ids grow in the order in which the customer chose the photos.
    photoIds: (row.photos?.docs ?? []).map(relationId).sort((first, second) => first - second),
    quantity: row.quantity,
    reason: row.reason,
    staffReply: row.staffReply ?? null,
    status: row.status,
  };
}
