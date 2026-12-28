import { match } from "ts-pattern";

import type { CatalogFilterValues } from "./_state.util";

export type CatalogDraftScope = "category" | "price" | "tags" | "all";

const noFilters: CatalogFilterValues = {
  brand: [],
  category: null,
  inStock: false,
  max: null,
  min: null,
  onSale: false,
  tag: [],
};

export function filterDraft(state: CatalogFilterValues): CatalogFilterValues {
  return {
    brand: [...state.brand],
    category: state.category,
    inStock: state.inStock,
    max: state.max,
    min: state.min,
    onSale: state.onSale,
    tag: [...state.tag],
  };
}

export function emptyDraft(scope: CatalogDraftScope, state: CatalogFilterValues): CatalogFilterValues {
  return match(scope)
    .with("category", () => ({ ...state, category: null }))
    .with("price", () => ({ ...state, max: null, min: null }))
    .with("tags", () => ({ ...state, tag: [] }))
    .with("all", () => filterDraft(noFilters))
    .exhaustive();
}

export function draftPatch(
  scope: CatalogDraftScope,
  draft: CatalogFilterValues,
  initial: CatalogFilterValues,
): Partial<CatalogFilterValues> {
  return match(scope)
    .with("category", () => ({ category: draft.category }))
    .with("price", () => ({ max: draft.max, min: draft.min }))
    .with("tags", () => ({ tag: draft.tag }))
    .with("all", () => {
      const { category, ...others } = draft;

      // A patch with a category leaves the category route, so it is there only when the visitor changed it.
      return category === initial.category ? others : draft;
    })
    .exhaustive();
}
