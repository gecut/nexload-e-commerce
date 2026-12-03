type MobileCatalogFilterSelection = {
  category?: string;
  maximumPrice?: number;
  minimumPrice?: number;
  sort: string;
  tags: string[];
};

const mobileFilterKeys = ["category", "min", "max", "tag", "sort"];

export const allMobileCatalogCategoriesValue = "__all_categories__";

export function mobileCatalogFilterSelectionCount({
  category,
  maximumPrice,
  minimumPrice,
  sort,
  tags,
}: MobileCatalogFilterSelection): number {
  return Number(Boolean(category))
    + Number(minimumPrice !== undefined || maximumPrice !== undefined)
    + tags.length
    + Number(sort !== "newest");
}

export function clearMobileCatalogFiltersHref(
  pathname: string,
  query: string,
): string {
  const next = new URLSearchParams(query);

  next.delete("page");
  for (const key of mobileFilterKeys) next.delete(key);

  const search = next.toString();

  return search ? `${pathname}?${search}` : pathname;
}

export function mobileCatalogFormHref(
  pathname: string,
  entries: Iterable<readonly [string, string]>,
): string {
  const next = new URLSearchParams();

  for (const [key, value] of entries) {
    if (key !== "page") next.append(key, value);
  }
  if (next.get("category") === allMobileCatalogCategoriesValue)
    next.delete("category");

  const search = next.toString();

  return search ? `${pathname}?${search}` : pathname;
}
