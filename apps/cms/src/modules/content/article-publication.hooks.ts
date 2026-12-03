import type { CacheInvalidationEvent } from "@repo/contracts/cms";
import type {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
} from "payload";

type Status = "draft" | "published";
type PublicationDocument = {
  _status?: Status | null
  id?: number | string
  publishedAt?: null | string
  publishedBy?: null | number | string | { id: number | string }
  slug?: string
};
type PublicationActor = {
  collection?: string
  id?: number | string
} | null | undefined;

function relationId(
  value: PublicationDocument["publishedBy"],
): null | number | string | undefined {
  if (value == null || typeof value !== "object") return value;

  return value.id;
}

export function prepareArticlePublication({
  actor,
  data,
  now,
  originalDoc,
}: {
  actor: PublicationActor
  data: Record<string, unknown>
  now: string
  originalDoc?: PublicationDocument
}): Record<string, unknown> {
  const next = { ...data, };
  const previousStatus = originalDoc?._status ?? "draft";
  const nextStatus = (data._status as Status | undefined) ?? previousStatus;
  const isPublishing = previousStatus !== "published" && nextStatus === "published";

  if (isPublishing) {
    next.publishedAt = now;
    if (actor?.collection === "staff" && actor.id != null) {
      next.publishedBy = actor.id;
    } else {
      delete next.publishedBy;
    }

    return next;
  }

  if ("publishedAt" in next) next.publishedAt = originalDoc?.publishedAt ?? null;
  if ("publishedBy" in next) {
    next.publishedBy = relationId(originalDoc?.publishedBy) ?? null;
  }

  return next;
}

export function resolveArticleInvalidation({
  doc,
  previousDoc,
}: {
  doc: PublicationDocument
  previousDoc?: PublicationDocument
}): CacheInvalidationEvent | null {
  const wasPublished = previousDoc?._status === "published";
  const isPublished = doc._status === "published";

  if (!wasPublished && !isPublished) return null;

  const action = isPublished
    ? (wasPublished ? "updated" : "created")
    : "deleted";

  return {
    action,
    affectedParents: [],
    entity: "content",
    ...(doc.id != null ? { id: String(doc.id), } : {}),
    ...(typeof doc.slug === "string" ? { slug: doc.slug, } : {}),
  };
}

const stampPublication: CollectionBeforeChangeHook = ({
  data,
  originalDoc,
  req,
}) => prepareArticlePublication({
  actor: req.user,
  data,
  now: new Date().toISOString(),
  originalDoc,
});

const enqueuePublicInvalidation: CollectionAfterChangeHook = async ({
  context,
  doc,
  previousDoc,
  req,
}) => {
  if (context.seed === true) return doc;
  const event = resolveArticleInvalidation({ doc, previousDoc, });

  if (!event) return doc;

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
    overrideAccess: true,
    req,
  });

  return doc;
};

export const articlePublicationHooks = {
  afterChange: [enqueuePublicInvalidation],
  beforeChange: [stampPublication],
} satisfies NonNullable<import("payload").CollectionConfig["hooks"]>;
