type TreeItem = { id: number | string; parentId: null | number | string };

export type CategoryBranch<T extends TreeItem> = T & { children: T[] };

/**
 * Groups a flat category list into its two-level tree, keeping the list's own order (the CMS
 * sorts by sortOrder, then title). A category whose parent is missing from the list, for
 * example an inactive parent, stands as a root so it is never lost.
 */
export function categoryTree<T extends TreeItem>(categories: readonly T[]): CategoryBranch<T>[] {
  const ids = new Set(categories.map((category) => category.id));
  const isRoot = (category: T) => category.parentId === null || !ids.has(category.parentId);

  return categories.filter(isRoot).map((root) => ({
    ...root,
    children: categories.filter((category) => !isRoot(category) && category.parentId === root.id),
  }));
}
