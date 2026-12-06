import type { inferParserType } from "nuqs/server";

import { createLoader, createParser, createSerializer, parseAsNativeArrayOf, parseAsString, parseAsStringLiteral } from "nuqs/server";
import { match } from "ts-pattern";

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
  const current = readCatalogState(new URLSearchParams(search));
  const base = route ? { ...current, category: null } : current;
  const categoryPathname = route ? `/shop/c/${route[1]}` : "/shop";
  const next = match(action)
    .with({ type: "filters" }, ({ patch }) => {
      const patched = { ...base, ...patch, page: 1 };

      if (patch.category === undefined) return { pathname: categoryPathname, state: patched };

      return {
        pathname: "/shop",
        state: {
          ...patched,
          category: patch.category ? decodeURIComponent(patch.category) : null,
        },
      };
    })
    .with({ type: "search" }, ({ query }) => ({
      pathname: categoryPathname,
      state: { ...base, q: query.trim(), page: 1 },
    }))
    .with({ type: "sort" }, ({ sort }) => ({
      pathname: categoryPathname,
      state: { ...base, sort, page: 1 },
    }))
    .with({ type: "page" }, ({ page }) => ({
      pathname: categoryPathname,
      state: { ...base, page: Number.isSafeInteger(page) ? Math.max(1, page) : 1 },
    }))
    .with({ type: "reset" }, () => ({
      pathname: "/shop",
      state: readCatalogState(new URLSearchParams()),
    }))
    .exhaustive();
  const nextPathname = next.pathname;
  const state = normalizeCatalogState(next.state);
  const nextSearch = serializeCatalogState(new URLSearchParams(search), state);

  return { pathname: nextPathname, search: nextSearch, href: `${nextPathname}${nextSearch}`, state };
}
