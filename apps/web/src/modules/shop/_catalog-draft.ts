import { match } from "ts-pattern";

import type { CatalogFilterValues, CatalogState } from "./_catalog-state";

export type CatalogDraftScope = "category" | "price" | "tags" | "all";
export function filterDraft(state: CatalogFilterValues): CatalogFilterValues {
  return { category: state.category, min: state.min, max: state.max, tag: [...state.tag] };
}
export function emptyDraft(scope: CatalogDraftScope, state: CatalogFilterValues): CatalogFilterValues {
  return {
    category: scope === "category" || scope === "all" ? null : state.category,
    min: scope === "price" || scope === "all" ? null : state.min,
    max: scope === "price" || scope === "all" ? null : state.max,
    tag: scope === "tags" || scope === "all" ? [] : state.tag,
  };
}
export function draftPatch(scope: CatalogDraftScope, draft: CatalogFilterValues, initial: CatalogFilterValues): Partial<CatalogState> {
  return match(scope)
    .with("category", () => ({ category: draft.category }))
    .with("price", () => ({ min: draft.min, max: draft.max }))
    .with("tags", () => ({ tag: draft.tag }))
    .with("all", () => ({
      min: draft.min, max: draft.max, tag: draft.tag,
      ...(draft.category === initial.category ? {} : { category: draft.category }),
    }))
    .exhaustive();
}
