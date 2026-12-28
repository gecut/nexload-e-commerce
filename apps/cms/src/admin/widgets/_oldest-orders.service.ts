import type { PayloadRequest } from "payload";

import { workQueues } from "@/admin/work-queues/queues.constants";
import { panelRead } from "@/shared/lib";

export type WaitingOrder = {
  buyer: string;
  createdAt: string;
  id: number;
  number: string;
  queueTitle: string;
};

/**
 * The orders that wait for staff, oldest first. Which statuses wait stands in `workQueues`.
 */
export async function readOldestOrders(req: PayloadRequest, limit = 5): Promise<WaitingOrder[]> {
  const queues = workQueues.filter((queue) => queue.stage === "waiting" && queue.collection === "orders");
  const { docs } = await panelRead(req, (scoped) => scoped.payload.find({
    collection: "orders",
    depth: 0,
    limit,
    overrideAccess: false,
    pagination: false,
    req: scoped,
    select: { createdAt: true, customerSnapshot: { firstName: true, lastName: true }, number: true, status: true },
    sort: ["createdAt", "id"],
    where: { status: { in: queues.map(({ status }) => status) } },
  }));

  return docs.map(({ createdAt, customerSnapshot, id, number, status }) => {
    const queue = queues.find((candidate) => candidate.status === status);

    if (!queue) throw new Error("ORDER_WITHOUT_QUEUE");

    return {
      buyer: `${customerSnapshot.firstName} ${customerSnapshot.lastName}`,
      createdAt,
      id,
      number,
      queueTitle: queue.title,
    };
  });
}
