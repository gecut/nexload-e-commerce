import type { Payload, ServerProps } from "payload";

import { cache } from "react";

import { currentCmsLogger } from "@/shared/lib";

import { type QueueStage, type WorkQueue, workQueues } from "./queues.constants";

/** `count` is null when the count failed, so that nobody reads a failure as "nothing waits". */
export type QueueCount = { count: number | null; queue: WorkQueue };

/**
 * Counts the queues of one stage that the person may read, in the order of `workQueues`.
 *
 * React `cache` shares one result per page load, and its key is the identity of the arguments. The menu slot and the
 * widgets of the start page get the same `payload`, `user` and `permissions` objects from Payload, so every caller
 * passes these props untouched: never `req.user`, which is another object, and never a copy.
 *
 * Failed counts write one log line per stage, not one per queue.
 */
export const countQueues = cache(async (
  stage: QueueStage,
  payload: Payload,
  user: ServerProps["user"],
  permissions: ServerProps["permissions"],
): Promise<QueueCount[]> => {
  if (!user) return [];

  // The permission comes first: `payload.count` throws `Forbidden` for a collection that the person may not read.
  const queues = workQueues.filter((queue) => (
    queue.stage === stage && permissions?.collections?.[queue.collection]?.read
  ));
  const results = await Promise.allSettled(queues.map(async (queue) => payload.count({
    collection: queue.collection,
    overrideAccess: false,
    user,
    where: { status: { equals: queue.status } },
  })));

  const failedQueues = queues.filter((_, index) => results[index]?.status === "rejected");
  const firstFailure = results.find((result) => result.status === "rejected");

  if (firstFailure) {
    currentCmsLogger("work-queues").warn(
      {
        err: firstFailure.reason as unknown,
        event: "admin.work_queue.count_failed",
        failedQueues: failedQueues.map((queue) => `${queue.collection}:${queue.status}`),
        outcome: "failure",
        stage,
      },
      "Work queue counts failed",
    );
  }

  return queues.map((queue, index) => {
    const result = results[index];

    return { count: result?.status === "fulfilled" ? result.value.totalDocs : null, queue };
  });
});
