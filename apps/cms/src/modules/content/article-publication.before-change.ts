import type { CollectionBeforeChangeHook } from "payload";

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

export const articlePublicationHooks = {
  beforeChange: [stampPublication],
} satisfies NonNullable<import("payload").CollectionConfig["hooks"]>;
