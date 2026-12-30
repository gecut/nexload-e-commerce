"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { catalogResultsHref } from "@/shared/lib";

import { addRecentSearch, clearRecentSearches, readRecentSearches } from "./_recent-searches.util";
import { useSuggestions } from "./_suggestions.feature.client";

type SearchFieldOptions = {
  /** The text of a field that was there before this one. */
  initialQuery?: string;
  /** How many products the look has room for. */
  pageSize: number;
};

/** A search field of the shop: its text, the products suggested for it, the searches of before and the way to all results. */
export function useSearchField({ initialQuery = "", pageSize }: SearchFieldOptions) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [terms, setTerms] = useState<string[]>([]);
  const suggestions = useSuggestions(query, pageSize);

  /** Opens all results of the text, or the whole shop without one. */
  function submit() {
    const term = query.trim();

    addRecentSearch(term);
    router.push(term === "" ? "/shop" : catalogResultsHref({ q: term }));
  }

  return {
    /** Before the link of a suggestion is followed: remembers the text that found it. */
    chooseSuggestion: () => void addRecentSearch(query),
    query,
    /** The searches of before, newest first. They are read when the look opens, because another field may have added one. */
    recent: {
      clear: () => {
        clearRecentSearches();
        setTerms([]);
      },
      read: () => setTerms(readRecentSearches()),
      terms,
    },
    setQuery,
    submit,
    suggestions,
  };
}
