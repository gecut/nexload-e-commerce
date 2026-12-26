import type { Payload, ServerProps } from "payload";

import { cache } from "react";

import { currentCmsLogger, panelRead } from "@/shared/lib";

import { type QueueStage, type WorkQueue, workQueues } from "./queues.constants";

/** `count` is null when the count failed, so that nobody reads a failure as "nothing waits". */
export type QueueCount = { count: number | null; queue: WorkQueue };

/*
 * Holds one run per page load, stage and person. The key is made of plain values, because Next also renders the
 * not-found page with every page, and Payload gives that one its own `user` and `permissions` objects.
 */
const runOfPageLoad = cache((_stage: QueueStage, _userId: number | string) => ({
  promise: null as null | Promise<QueueCount[]>,
}));

/**
 * Counts the queues of one stage that the person may read, in the order of `workQueues`. The menu and the widgets of
 * the start page share one run per page load. The first call decides what is counted, so every caller passes the full
 * permissions of the signed-in person.
 *
 * Failed counts write one log line per stage, not one per queue.
 */
export function countQueues(
  stage: QueueStage,
  payload: Payload,
  user: ServerProps["user"],
  permissions: ServerProps["permissions"],
): Promise<QueueCount[]> {
  if (!user) return Promise.resolve([]);

  const run = runOfPageLoad(stage, user.id);

  run.promise ??= countStage(stage, payload, user, permissions);

  return run.promise;
}

async function countStage(
  stage: QueueStage,
  payload: Payload,
  user: NonNullable<ServerProps["user"]>,
  permissions: ServerProps["permissions"],
): Promise<QueueCount[]> {
  // The permission comes first: `payload.count` throws `Forbidden` for a collection that the person may not read.
  const queues = workQueues.filter((queue) => (
    queue.stage === stage && permissions?.collections?.[queue.collection]?.read
  ));
  // Each count has a transaction of its own, so that one that fails does not take the others along.
  const results = await Promise.allSettled(queues.map(async (queue) => panelRead({ payload, user }, (req) => (
    payload.count({
      collection: queue.collection,
      overrideAccess: false,
      req,
      where: { status: { equals: queue.status } },
    })
  ))));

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
}
