"use client";

import { useEffect, useMemo, useReducer, useRef } from "react";

import { browserApi } from "@/shared/lib/client";

import {
  createSuggestionCache,
  initialSuggestionStore,
  normalizeSuggestionQuery,
  reduceSuggestions,
  type SuggestionState,
} from "./_suggestions.util";

const DEBOUNCE_MS = 180;
const LOADING_AFTER_MS = 300;

// Module-level on purpose: the cache outlives the panel and is shared by the desktop and mobile fields.
const cache = createSuggestionCache(20);

/**
 * Requests are never aborted: the API client logs every aborted fetch.
 * A response is dropped when a newer request number exists (see `reduceSuggestions`).
 * Failed fetches are already logged by the API client, so nothing is logged here.
 */
export function useSuggestions(raw: string, pageSize: number): SuggestionState {
  const [store, dispatch] = useReducer(reduceSuggestions, initialSuggestionStore);
  const sequence = useRef(0);
  const query = useMemo(() => normalizeSuggestionQuery(raw), [raw]);

  useEffect(() => {
    if (query === null) {
      sequence.current += 1;
      dispatch({ seq: sequence.current, type: "reset" });

      return;
    }

    const key = `${pageSize}:${query}`;
    const cached = cache.get(key);

    if (cached) {
      sequence.current += 1;
      dispatch({ ...cached, query, seq: sequence.current, type: "loaded" });

      return;
    }

    let slowTimer: ReturnType<typeof setTimeout> | undefined;
    const debounceTimer = setTimeout(() => {
      sequence.current += 1;

      const seq = sequence.current;

      dispatch({ seq, type: "started" });
      slowTimer = setTimeout(() => dispatch({ seq, type: "slow" }), LOADING_AFTER_MS);

      browserApi.catalog.listing({ page: 1, pageSize, query }).then(
        ({ items, totalItems: total }) => {
          cache.set(key, { items, total });
          dispatch({ items, query, seq, total, type: "loaded" });
        },
        () => dispatch({ query, seq, type: "failed" }),
      )
        .finally(() => clearTimeout(slowTimer));
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(debounceTimer);
      clearTimeout(slowTimer);
    };
  }, [query, pageSize]);

  return store.suggestion;
}
