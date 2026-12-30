"use client";

import { useState } from "react";

import { useCatalogCommands, useCatalogStatus } from "./listing.feature.client";

/**
 * The search inside a listing. Give the part that uses it `identity` of `useCatalogStatus` as its key, so the text follows
 * the results on the screen.
 */
export function useCatalogSearch() {
  const { filters, pending } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const [query, setQuery] = useState(filters.q);

  function submit(value: string) {
    const trimmed = value.trim();

    if (trimmed === filters.q) return;
    commit({ type: "search", query: trimmed });
  }

  function clear() {
    setQuery("");
    if (filters.q) {
      commit({ type: "search", query: "" });
    }
  }

  return { clear, isPending: pending, query, setQuery, submit };
}
