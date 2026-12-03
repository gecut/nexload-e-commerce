import type { inferParserType } from "nuqs/server";

import { createLoader, createParser, createSerializer, parseAsNativeArrayOf, parseAsString, parseAsStringLiteral } from "nuqs/server";

const nonnegativeInteger = createParser({
  parse(value) {
    if (!/^\d+$/.test(value)) return null;
    const number = Number(value);

    return Number.isSafeInteger(number) ? number : null;
  },
  serialize: String,
});

export const catalogParsers = {
  q: parseAsString.withDefault(""),
  category: parseAsString,
  min: nonnegativeInteger,
  max: nonnegativeInteger,
  tag: parseAsNativeArrayOf(parseAsString),
  sort: parseAsStringLiteral(["newest", "price-asc", "price-desc"]).withDefault("newest"),
  page: nonnegativeInteger.withDefault(1),
};

export type CatalogState = inferParserType<typeof catalogParsers>;
export type CatalogFilterValues = Pick<CatalogState, "category" | "min" | "max" | "tag">;
export type CatalogAction =
  | { type: "filters"; patch: Partial<CatalogFilterValues> }
  | { type: "search"; query: string }
  | { type: "sort"; sort: CatalogState["sort"] }
  | { type: "page"; page: number }
  | { type: "reset" };

const loadCatalog = createLoader(catalogParsers);
export const serializeCatalogState = createSerializer(catalogParsers);

export function normalizeCatalogState(state: CatalogState): CatalogState {
  const inverted = state.min !== null && state.max !== null && state.min > state.max;

  return {
    ...state,
    category: state.category || null,
    min: inverted ? null : state.min,
    max: inverted ? null : state.max,
    tag: [...new Set(state.tag.filter(Boolean))],
    page: Math.max(1, state.page),
  };
}

export function readCatalogState(input: URLSearchParams): CatalogState {
  return normalizeCatalogState(loadCatalog(input));
}

export function catalogNavigation(pathname: string, search: string, action: CatalogAction) {
  const route = /^\/shop\/c\/([^/]+)(?:\/page\/[^/]+)?\/?$/.exec(pathname);
  let nextPathname = route ? `/shop/c/${route[1]}` : "/shop";
  let state = readCatalogState(new URLSearchParams(search));

  if (route) state.category = null;
  switch (action.type) {
    case "filters": {
      state = { ...state, ...action.patch, page: 1 };
      if (action.patch.category !== undefined) {
        nextPathname = "/shop";
        state.category = action.patch.category
          ? decodeURIComponent(action.patch.category)
          : null;
      }
      break;
    }
    case "search": state = { ...state, q: action.query.trim(), page: 1 }; break;
    case "sort": state = { ...state, sort: action.sort, page: 1 }; break;
    case "page": state = { ...state, page: Number.isSafeInteger(action.page) ? Math.max(1, action.page) : 1 }; break;
    case "reset": {
      nextPathname = "/shop";
      state = readCatalogState(new URLSearchParams());
      break;
    }
  }
  state = normalizeCatalogState(state);
  const nextSearch = serializeCatalogState(new URLSearchParams(search), state);

  return { pathname: nextPathname, search: nextSearch, href: `${nextPathname}${nextSearch}`, state };
}
