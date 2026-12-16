import type { Settings } from "meilisearch";

// Attribute order matters for searchable attributes and ranking rules; the
// filterable and sortable lists are sets, so they are compared sorted.
function comparableSettings(settings: Settings) {
  const filterable = settings.filterableAttributes;
  const sizes = settings.typoTolerance?.minWordSizeForTypos;

  return {
    faceting: settings.faceting?.maxValuesPerFacet,
    filterable: filterable === undefined || filterable === null ? filterable : filterable.map(String).toSorted(),
    localized: settings.localizedAttributes,
    pagination: settings.pagination?.maxTotalHits,
    ranking: settings.rankingRules,
    searchable: settings.searchableAttributes,
    sortable: settings.sortableAttributes?.toSorted(),
    typoSizes: { oneTypo: sizes?.oneTypo, twoTypos: sizes?.twoTypos },
  };
}

/** True when the settings the search relies on differ. Extra keys Meilisearch fills in are ignored. */
export function settingsDiffer(actual: Settings, expected: Settings): boolean {
  return JSON.stringify(comparableSettings(actual)) !== JSON.stringify(comparableSettings(expected));
}
