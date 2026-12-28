import { toSearchKey } from "@nexload-sdk/persian/text";

import { normalizeSuggestionQuery } from "./_suggestions.util";

const STORAGE_KEY = "shop:recent-searches";
const MAX_ENTRIES = 6;

function resolveStorage(storage?: null | Storage): null | Storage {
  if (storage !== undefined) return storage;

  // Private mode can throw on the property access itself.
  try {
    return (globalThis as { localStorage?: Storage }).localStorage ?? null;
  } catch {
    return null;
  }
}

export function readRecentSearches(storage?: null | Storage): string[] {
  try {
    const target = resolveStorage(storage);
    const raw = target?.getItem(STORAGE_KEY);

    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((entry): entry is string => typeof entry === "string" && entry.trim() !== "")
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function addRecentSearch(query: string, storage?: null | Storage): string[] {
  const trimmed = query.trim();

  // Same gate as suggestions: junk queries are never remembered.
  if (normalizeSuggestionQuery(trimmed) === null) return readRecentSearches(storage);

  const key = toSearchKey(trimmed);
  const next = [
    trimmed,
    ...readRecentSearches(storage).filter((entry) => toSearchKey(entry) !== key),
  ].slice(0, MAX_ENTRIES);

  try {
    resolveStorage(storage)?.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Writes fail silently: recent searches are a convenience only.
    return [];
  }

  return next;
}

export function clearRecentSearches(storage?: null | Storage): void {
  try {
    resolveStorage(storage)?.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
