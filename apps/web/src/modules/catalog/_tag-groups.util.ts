import type { AwaitedCatalogFacets } from "./awaited.types";

type CatalogTag = AwaitedCatalogFacets["tags"][number];
type FilterTagGroup = Exclude<CatalogTag["group"], "promo">;

/** The filter folds, in reading order; `promo` tags are not filters and show as quick chips above the grid. */
const filterGroups: ReadonlyArray<{ defaultOpen: boolean; group: FilterTagGroup; label: string }> = [
  { defaultOpen: true, group: "season", label: "فصل" },
  { defaultOpen: true, group: "material", label: "جنس" },
  { defaultOpen: false, group: "style", label: "مدل" },
  { defaultOpen: false, group: "customization", label: "سفارشی‌سازی" },
  { defaultOpen: false, group: "audience", label: "مخاطب" },
  { defaultOpen: false, group: "other", label: "سایر" },
];

export type TagFilterGroup = {
  /** Open on first render: a group read first, or one that already holds a selection. */
  defaultOpen: boolean;
  group: FilterTagGroup;
  label: string;
  selectedCount: number;
  tags: CatalogTag[];
};

/**
 * The non-empty filter groups with their tags, in the panel's order. `startClosed` (the phone
 * sheet, owner decision 2026-12-09) closes every group except one that holds a selection.
 */
export function tagFilterGroups(
  tags: readonly CatalogTag[],
  selected: readonly string[],
  { startClosed = false }: { startClosed?: boolean } = {},
): TagFilterGroup[] {
  return filterGroups.flatMap(({ defaultOpen, group, label }) => {
    const groupTags = tags.filter((tag) => tag.group === group);

    if (groupTags.length === 0) return [];
    const selectedCount = groupTags.filter((tag) => selected.includes(tag.slug)).length;

    return [{ defaultOpen: (defaultOpen && !startClosed) || selectedCount > 0, group, label, selectedCount, tags: groupTags }];
  });
}

/** The promotional tags, shown as quick chips under the toolbar. */
export function promoTags(tags: readonly CatalogTag[]): CatalogTag[] {
  return tags.filter((tag) => tag.group === "promo");
}
