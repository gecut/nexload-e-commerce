// Client-only entry point: these touch `localStorage` or the browser API client.
export { addRecentSearch, clearRecentSearches, readRecentSearches } from "./_recent-searches.util";
export { useSuggestions } from "./_suggestions.hook.client";
export { DesktopSearch } from "./desktop-search.comp.client";
export { MobileSearchSheet } from "./mobile-search-sheet.comp.client";
