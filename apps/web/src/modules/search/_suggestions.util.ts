import { match } from "ts-pattern";

import type { browserApi } from "@/shared/lib/client";

import { toSearchQuery } from "@nexload-sdk/persian/text";

export type ProductCard = Awaited<ReturnType<typeof browserApi.catalog.listing>>["items"][number];

export type SuggestionState =
  | { items: ProductCard[]; query: string; status: "ready"; total: number }
  // `previous*` describe what was on screen when the load turned slow; the list stays in place, dimmed.
  | { previous: ProductCard[]; previousQuery: null | string; previousTotal: number; status: "loading" }
  | { query: string; status: "empty" }
  | { query: string; status: "error" }
  | { status: "idle" };

// `seq` is the newest request number; a response carrying a lower one is stale.
export type SuggestionStore = { seq: number; suggestion: SuggestionState };

export type SuggestionAction =
  | { query: string; seq: number; type: "failed" }
  | { query: string; seq: number; total: number; type: "loaded"; items: ProductCard[] }
  | { seq: number; type: "reset" }
  | { seq: number; type: "slow" }
  | { seq: number; type: "started" };

export const initialSuggestionStore: SuggestionStore = { seq: 0, suggestion: { status: "idle" } };

const MAX_QUERY_LENGTH = 200;
const MIN_QUERY_LENGTH = 2;

export function normalizeSuggestionQuery(raw: string): null | string {
  const query = toSearchQuery(raw, { escape: false });

  if (query.length < MIN_QUERY_LENGTH || !/[\p{L}\p{N}]/u.test(query)) return null;

  // Drop a trailing lone high surrogate the clamp may leave behind.
  return query.slice(0, MAX_QUERY_LENGTH).replace(/[\uD800-\uDBFF]$/u, "");
}

type Previous = Omit<Extract<SuggestionState, { status: "loading" }>, "status">;

function previousOf(suggestion: SuggestionState): Previous {
  return match<SuggestionState, Previous>(suggestion)
    .with({ status: "ready" }, ({ items, query, total }) => ({ previous: items, previousQuery: query, previousTotal: total }))
    .with({ status: "loading" }, ({ previous, previousQuery, previousTotal }) => ({ previous, previousQuery, previousTotal }))
    .with({ status: "empty" }, { status: "error" }, ({ query }) => ({ previous: [], previousQuery: query, previousTotal: 0 }))
    .with({ status: "idle" }, () => ({ previous: [], previousQuery: null, previousTotal: 0 }))
    .exhaustive();
}

export function reduceSuggestions(store: SuggestionStore, action: SuggestionAction): SuggestionStore {
  return match<SuggestionAction, SuggestionStore>(action)
    .with({ type: "started" }, ({ seq }) => ({ ...store, seq: Math.max(store.seq, seq) }))
    .with({ type: "reset" }, ({ seq }) => (
      seq < store.seq ? store : { seq, suggestion: { status: "idle" }}
    ))
    .with({ type: "slow" }, ({ seq }) => (
      seq !== store.seq
        ? store
        : { ...store, suggestion: { ...previousOf(store.suggestion), status: "loading" } }
    ))
    .with({ type: "loaded" }, ({ items, query, seq, total }) => {
      if (seq < store.seq) return store;

      return {
        seq,
        suggestion: items.length === 0
          ? { query, status: "empty" }
          : { items, query, status: "ready", total },
      };
    })
    .with({ type: "failed" }, ({ query, seq }) => (
      seq < store.seq ? store : { seq, suggestion: { query, status: "error" } }
    ))
    .exhaustive();
}

type CacheValue = { items: ProductCard[]; total: number };

/** An answer names the price changes of the next hour only, so it is kept for much less than that. */
export const SUGGESTION_LIFETIME_MS = 5 * 60 * 1000;

export function createSuggestionCache(limit = 20, now: () => number = Date.now) {
  const entries = new Map<string, CacheValue & { expiresAt: number }>();

  return {
    get(key: string): CacheValue | undefined {
      const entry = entries.get(key);

      if (!entry) return undefined;
      entries.delete(key);
      if (entry.expiresAt <= now()) return undefined;
      entries.set(key, entry);

      return { items: entry.items, total: entry.total };
    },
    set(key: string, value: CacheValue): void {
      entries.delete(key);
      entries.set(key, { ...value, expiresAt: now() + SUGGESTION_LIFETIME_MS });
      while (entries.size > limit) {
        const oldest = entries.keys().next();

        if (oldest.done) break;
        entries.delete(oldest.value);
      }
    },
  };
}
