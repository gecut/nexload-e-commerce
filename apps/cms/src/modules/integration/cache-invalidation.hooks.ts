import type { CacheInvalidationEvent } from "@repo/contracts/cms";
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
} from "payload";

type CacheEntity = CacheInvalidationEvent["entity"];

async function enqueue(
  event: CacheInvalidationEvent,
  req: Parameters<CollectionAfterChangeHook>[0]["req"],
) {
  await req.payload.create({
    collection: "outbox-events",
    data: {
      aggregate: event.entity,
      aggregateId: event.id,
      nextAttemptAt: new Date().toISOString(),
      payload: event,
      status: "pending",
      type: "cache.invalidate",
    },
    overrideAccess: false,
    req,
    user: req.user,
  });
}

export function cacheInvalidationHooks(entity: CacheEntity): {
  afterChange: CollectionAfterChangeHook[]
  afterDelete: CollectionAfterDeleteHook[]
} {
  return {
    afterChange: [
      async ({ context, doc, operation, req, }) => {
        if (context.seed === true) return doc;
        await enqueue({
          action: operation === "create" ? "created" : "updated",
          affectedParents: [],
          entity,
          id: String(doc.id),
          ...(typeof doc.slug === "string" ? { slug: doc.slug, } : {}),
        }, req);

        return doc;
      }
    ],
    afterDelete: [
      async ({ context, doc, req, }) => {
        if (context.seed === true) return doc;
        await enqueue({
          action: "deleted",
          affectedParents: [],
          entity,
          id: String(doc.id),
          ...(typeof doc.slug === "string" ? { slug: doc.slug, } : {}),
        }, req);

        return doc;
      }
    ],
  };
}
