"use client";

import { CheckboxGroup } from "@heroui/react";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { FilterFold } from "./_filter-fold.comp.client";
import { TagChip } from "./_tag-chip.comp.client";
import { tagFilterGroups } from "./_tag-groups.util";

type CatalogTagFieldsProps = {
  disabled?: boolean;
  /** On the phone sheet's grey card: every group starts closed unless it holds a selection, and the chips rest on white. */
  onCard?: boolean;
  onChange?: (tags: string[]) => void;
  selectedTags: string[];
  tags: AwaitedCatalogFacets["tags"];
};

/**
 * The feature filter (owner decision 2026-12-09): one fold per tag group (season, material,
 * style…), so a visitor scans a few named rows instead of one wall of chips. Promotional tags are
 * not filters here; they show as quick chips under the toolbar. One checkbox group spans every
 * fold, so a selection made by those chips survives a change made here.
 */
export function CatalogTagFields({
  disabled,
  onCard = false,
  onChange = () => undefined,
  selectedTags,
  tags,
}: CatalogTagFieldsProps) {
  const groups = tagFilterGroups(tags, selectedTags, { startClosed: onCard });

  if (groups.length === 0) {
    return <p className="text-muted type-body">ویژگی‌ای برای فیلتر کردن موجود نیست.</p>;
  }

  return (
    <CheckboxGroup
      aria-label="ویژگی‌ها"
      className="grid gap-2"
      data-base-ui-swipe-ignore
      isDisabled={disabled}
      name="tag"
      onChange={onChange}
      value={selectedTags}
    >
      {groups.map((group) => (
        <FilterFold
          key={group.group}
          count={group.selectedCount}
          defaultOpen={group.defaultOpen}
          label={group.label}
        >
          {/* Even columns, every chip filling its cell (owner request 2026-12-09): the groups read as tidy blocks. */}
          <div className="grid grid-cols-2 gap-2">
            {group.tags.map((tag) => (
              <TagChip key={tag.slug} fill onCard={onCard} title={tag.title} value={tag.slug} />
            ))}
          </div>
        </FilterFold>
      ))}
    </CheckboxGroup>
  );
}
