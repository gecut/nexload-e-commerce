import { match } from "ts-pattern";

import type { CatalogFilterValues, CatalogState } from "./_catalog-state";

export type CatalogDraftScope = "category" | "price" | "tags" | "all";
export function filterDraft(state: CatalogFilterValues): CatalogFilterValues {
  return { category: state.category, min: state.min, max: state.max, tag: [...state.tag] };
}
export function emptyDraft(scope: CatalogDraftScope, state: CatalogFilterValues): CatalogFilterValues {
  return match(scope)
    .with("category", () => ({ category: null, min: state.min, max: state.max, tag: state.tag }))
    .with("price", () => ({ category: state.category, min: null, max: null, tag: state.tag }))
    .with("tags", () => ({ category: state.category, min: state.min, max: state.max, tag: [] }))
    .with("all", () => ({ category: null, min: null, max: null, tag: [] }))
    .exhaustive();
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
