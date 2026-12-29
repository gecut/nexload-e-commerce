// Client-only entry point: these touch `localStorage` or the browser API client.
export { addRecentSearch, clearRecentSearches, readRecentSearches } from "./_recent-searches.util";
export { useSuggestions } from "./_suggestions.hook.client";
export { DeferredDesktopSearch } from "./deferred-desktop-search.comp.client";
export { DeferredMobileSearchSheet } from "./deferred-mobile-search-sheet.comp.client";
