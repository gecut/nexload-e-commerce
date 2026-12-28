import type { PayloadRequest } from "payload";

import { relationId } from "@/shared/lib";

import type { Order, OrderItem } from "../../generated/payload-types";

import { withDescendants } from "./_category-tree.util";
import { returnEligibility, type ReturnLine, type ReturnPolicy, returnWindow } from "./_eligibility.service";

/** The products among `productIds` in a category that the shop does not take back, or in any level below one. */
async function excludedProductIds(req: PayloadRequest, categoryIds: number[], productIds: number[]): Promise<Set<number>> {
  if (categoryIds.length === 0 || productIds.length === 0) return new Set();
  // Deliberate overrideAccess exception: a category that the site hides is still excluded, and its row stays here.
  const { docs: categories } = await req.payload.find({
    collection: "categories",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    select: { parent: true, },
  });
  // Deliberate overrideAccess exception: the product may have left the site since the order was placed.
  const { docs: links } = await req.payload.find({
    collection: "product-categories",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    select: { product: true, },
    where: {
      category: { in: [...withDescendants(categoryIds, categories)], },
      product: { in: productIds, },
    },
  });

  return new Set(links.map(({ product }) => relationId(product)));
}

export type OrderLine = ReturnLine & { item: OrderItem };

/**
 * The lines of the orders with what earlier requests and the excluded categories leave of them, by order, in a fixed
 * number of queries. The caller proves who owns the orders. A line whose product was deleted has no category any more,
 * so it is not excluded.
 */
export async function returnLinesByOrder(
  req: PayloadRequest,
  policy: ReturnPolicy,
  orderIds: number[],
): Promise<Map<number, OrderLine[]>> {
  if (orderIds.length === 0) return new Map();
  // Deliberate overrideAccess exception: the owner was checked by the caller, and the rows stay on the server.
  const { docs: items } = await req.payload.find({
    collection: "order-items",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    sort: "id",
    where: { order: { in: orderIds, }, },
  });
  // Deliberate overrideAccess exception: as above.
  const { docs: requests } = await req.payload.find({
    collection: "order-returns",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    select: { orderItem: true, quantity: true, },
    where: { order: { in: orderIds, }, status: { not_equals: "rejected", }, },
  });
  const requested = new Map<number, number>();

  for (const { orderItem, quantity } of requests) {
    requested.set(relationId(orderItem), (requested.get(relationId(orderItem)) ?? 0) + quantity);
  }
  const products = items.flatMap(({ product }) => (product ? [relationId(product)] : []));
  const excluded = await excludedProductIds(req, policy.excludedCategoryIds, products);
  const lines = items.map((item) => ({
    id: item.id,
    isExcluded: Boolean(item.product) && excluded.has(relationId(item.product ?? 0)),
    item,
    orderedQuantity: item.quantity,
    requestedQuantity: requested.get(item.id) ?? 0,
  }));

  return Map.groupBy(lines, ({ item }) => relationId(item.order));
}

/**
 * The orders that take a request now. A list of orders asks once for all of them, and reads nothing while the shop
 * takes no returns or no window is open.
 */
export async function ordersTakingReturns(
  req: PayloadRequest,
  policy: ReturnPolicy,
  orders: Pick<Order, "deliveredAt" | "id" | "shippedAt" | "status">[],
): Promise<Set<number>> {
  const now = new Date();
  const open = orders.filter((order) => returnWindow({ now, order, policy }).refusal === null);
  const lines = await returnLinesByOrder(req, policy, open.map(({ id }) => id));

  return new Set(open.flatMap((order) => (
    returnEligibility({ lines: lines.get(order.id) ?? [], now, order, policy, }).refusal === null ? [order.id] : []
  )));
}
