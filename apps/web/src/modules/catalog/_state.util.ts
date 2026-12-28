import type { inferParserType } from "nuqs/server";

import {
  createLoader,
  createParser,
  createSerializer,
  parseAsNativeArrayOf,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";
import { match } from "ts-pattern";

const nonnegativeInteger = createParser({
  parse(value) {
    if (!/^\d+$/.test(value)) return null;
    const number = Number(value);

    return Number.isSafeInteger(number) ? number : null;
  },
  serialize: String,
});

/** A filter that is on or absent: `inStock=1`. Any other value reads as off. */
const flag = createParser<boolean>({
  parse: (value) => (value === "1" ? true : null),
  serialize: () => "1",
}).withDefault(false);

export const catalogParsers = {
  q: parseAsString.withDefault(""),
  category: parseAsString,
  min: nonnegativeInteger,
  max: nonnegativeInteger,
  tag: parseAsNativeArrayOf(parseAsString),
  brand: parseAsNativeArrayOf(parseAsString),
  inStock: flag,
  onSale: flag,
  sort: parseAsStringLiteral([
    "newest",
    "best-selling",
    "price-asc",
    "price-desc",
  ]).withDefault("newest"),
  page: nonnegativeInteger.withDefault(1),
  /** The units the visitor plans to buy: cards show the unit price that quantity reaches. */
  qty: nonnegativeInteger.withDefault(1),
};

export type CatalogState = inferParserType<typeof catalogParsers>;
export type CatalogFilterValues = Pick<
  CatalogState,
  "brand" | "category" | "inStock" | "max" | "min" | "onSale" | "tag"
>;
export type CatalogAction =
  | { type: "filters"; patch: Partial<CatalogFilterValues> }
  | { type: "search"; query: string }
  | { type: "sort"; sort: CatalogState["sort"] }
  | { type: "page"; page: number }
  | { type: "quantity"; quantity: number }
  | { type: "reset" };

const loadCatalog = createLoader(catalogParsers);
export const serializeCatalogState = createSerializer(catalogParsers);

// The catalog listing contract rejects a longer query, which would send /shop to its error page.
const MAX_QUERY_LENGTH = 200;

// The same contract takes at most this many tags and this many brands.
const MAX_LIST_LENGTH = 20;

function clampList(slugs: readonly string[]): string[] {
  return [...new Set(slugs.filter(Boolean))].slice(0, MAX_LIST_LENGTH);
}

/** Clamps the search to the contract's limit; a trailing lone high surrogate the cut leaves behind is dropped. */
function clampQuery(q: string): string {
  return q
    .trim()
    .slice(0, MAX_QUERY_LENGTH)
    .replace(/[\uD800-\uDBFF]$/u, "");
}

export function normalizeCatalogState(state: CatalogState): CatalogState {
  const inverted =
    state.min !== null && state.max !== null && state.min > state.max;

  return {
    ...state,
    q: clampQuery(state.q),
    category: state.category || null,
    min: inverted ? null : state.min,
    max: inverted ? null : state.max,
    tag: clampList(state.tag),
    brand: clampList(state.brand),
    page: Math.max(1, state.page),
    qty: Math.max(1, state.qty),
  };
}

export function readCatalogState(input: URLSearchParams): CatalogState {
  return normalizeCatalogState(loadCatalog(input));
}

export function catalogNavigation(
  pathname: string,
  search: string,
  action: CatalogAction,
) {
  const route = /^\/shop\/c\/([^/]+)(?:\/page\/[^/]+)?\/?$/.exec(pathname);
  const current = readCatalogState(new URLSearchParams(search));
  const base = route ? { ...current, category: null } : current;
  const categoryPathname = route ? `/shop/c/${route[1]}` : "/shop";
  const next = match(action)
    .with({ type: "filters" }, ({ patch }) => {
      const patched = { ...base, ...patch, page: 1 };

      if (patch.category === undefined)
        return { pathname: categoryPathname, state: patched };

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
      state: {
        ...base,
        page: Number.isSafeInteger(page) ? Math.max(1, page) : 1,
      },
    }))
    // The quantity changes only the prices shown, so the visitor keeps their page.
    .with({ type: "quantity" }, ({ quantity }) => ({
      pathname: route ? pathname : "/shop",
      state: {
        ...current,
        qty: Number.isSafeInteger(quantity) ? Math.max(1, quantity) : 1,
      },
    }))
    .with({ type: "reset" }, () => ({
      pathname: "/shop",
      // The quantity is how the visitor buys, not a filter, so clearing the filters keeps it.
      state: { ...readCatalogState(new URLSearchParams()), qty: current.qty },
    }))
    .exhaustive();
  const nextPathname = next.pathname;
  const state = normalizeCatalogState(next.state);
  const nextSearch = serializeCatalogState(new URLSearchParams(search), state);

  return {
    pathname: nextPathname,
    search: nextSearch,
    href: `${nextPathname}${nextSearch}`,
    state,
  };
}
