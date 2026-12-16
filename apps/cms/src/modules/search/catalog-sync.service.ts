import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig } from "payload";

import { relationId } from "@/shared/lib";

import { enqueueCatalogSearchRebuild, enqueueProductSearchSync } from "./enqueue.service";

type ProductRef = number | { id: number };
type WithProduct = { product?: null | ProductRef };

interface SearchSyncHooks {
  afterChange: CollectionAfterChangeHook[];
  afterDelete: CollectionAfterDeleteHook[];
}

function productIdsOf(...docs: readonly (null | undefined | WithProduct)[]): number[] {
  const ids = docs.flatMap((doc) => (doc?.product == null ? [] : [relationId(doc.product)]));

  return [...new Set(ids)];
}

/** Enqueue hooks for `products`: the changed or deleted product itself. */
export function productSearchHooks(): SearchSyncHooks {
  return {
    afterChange: [async ({ doc, req }) => {
      await enqueueProductSearchSync(req, doc.id);

      return doc;
    }],
    afterDelete: [async ({ doc, req }) => {
      await enqueueProductSearchSync(req, doc.id);

      return doc;
    }],
  };
}

/** Enqueue hooks for collections that point at a product (variants, category and tag links). */
export function productRelationSearchHooks(): SearchSyncHooks {
  return {
    afterChange: [async ({ doc, previousDoc, req }) => {
      for (const id of productIdsOf(doc, previousDoc)) await enqueueProductSearchSync(req, id);

      return doc;
    }],
    afterDelete: [async ({ doc, req }) => {
      for (const id of productIdsOf(doc)) await enqueueProductSearchSync(req, id);

      return doc;
    }],
  };
}

function valueKey(value: unknown): string {
  return String(JSON.stringify(value instanceof Object && "id" in value ? value.id : value));
}

/** Enqueue a rebuild when a taxonomy document changes in one of `fields`, or is deleted. */
export function taxonomySearchHooks(fields: readonly string[]): SearchSyncHooks {
  return {
    afterChange: [async ({ doc, operation, previousDoc, req }) => {
      // A new taxonomy row has no linked products; the first link enqueues its own product sync.
      if (operation !== "update") return doc;

      const before: Record<string, unknown> = previousDoc ?? {};
      const after: Record<string, unknown> = doc;
      const changed = fields.some((field) => valueKey(before[field]) !== valueKey(after[field]));

      if (changed) await enqueueCatalogSearchRebuild(req);

      return doc;
    }],
    afterDelete: [async ({ doc, req }) => {
      await enqueueCatalogSearchRebuild(req);

      return doc;
    }],
  };
}

/** Appends the search hooks to a collection's existing `hooks`, keeping every hook already there. */
export function mergeSearchHooks(base: CollectionConfig["hooks"], search: SearchSyncHooks): NonNullable<CollectionConfig["hooks"]> {
  return {
    ...base,
    afterChange: [...(base?.afterChange ?? []), ...search.afterChange],
    afterDelete: [...(base?.afterDelete ?? []), ...search.afterDelete],
  };
}
