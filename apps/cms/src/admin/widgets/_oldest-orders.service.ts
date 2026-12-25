import type { PayloadRequest } from "payload";

import { workQueues } from "@/admin/work-queues/queues.constants";
import { panelRead } from "@/shared/lib";

type OrderCollection = "custom-orders" | "orders";

export type WaitingOrder = {
  buyer: string;
  collection: OrderCollection;
  createdAt: string;
  id: number;
  number: string;
  queueTitle: string;
};

/**
 * The orders and custom orders that wait for staff, oldest first. Which statuses wait stands in `workQueues`.
 */
export async function readOldestOrders(req: PayloadRequest, limit = 5): Promise<WaitingOrder[]> {
  const lists = await Promise.all([
    readWaiting("orders", req, limit),
    readWaiting("custom-orders", req, limit),
  ]);

  return lists.flat()
    .sort((first, second) => Date.parse(first.createdAt) - Date.parse(second.createdAt))
    .slice(0, limit);
}

async function readWaiting(collection: OrderCollection, pageRequest: PayloadRequest, limit: number): Promise<WaitingOrder[]> {
  const queues = workQueues.filter((queue) => queue.stage === "waiting" && queue.collection === collection);
  const { docs } = await panelRead(pageRequest, (req) => req.payload.find({
    collection,
    depth: 0,
    limit,
    overrideAccess: false,
    pagination: false,
    req,
    select: { createdAt: true, customerSnapshot: { firstName: true, lastName: true }, number: true, status: true },
    sort: ["createdAt", "id"],
    where: { status: { in: queues.map(({ status }) => status) } },
  }));

  return docs.map(({ createdAt, customerSnapshot, id, number, status }) => {
    const queue = queues.find((candidate) => candidate.status === status);

    if (!queue) throw new Error("ORDER_WITHOUT_QUEUE");

    return {
      buyer: `${customerSnapshot.firstName} ${customerSnapshot.lastName}`,
      collection,
      createdAt,
      id,
      number,
      queueTitle: queue.title,
    };
  });
}
