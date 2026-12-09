"use client";

import { CheckboxGroup } from "@heroui/react";

import { useCatalogCommands, useCatalogData, useCatalogStatus } from "./_context.hook.client";
import { TagChip } from "./_tag-chip.comp.client";
import { promoTags } from "./_tag-groups.util";

/**
 * The promotional tags as quick chips under the toolbar (owner decision 2026-12-09): «پرفروش»,
 * «تخفیف ویژه»… are collections, not product features, so they sit by the results instead of in
 * the filter panel. They write the same `tag` parameter as the panel.
 */
export function CatalogPromoChips() {
  const { facets } = useCatalogData();
  const { filters, pending } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  const tags = promoTags(facets.tags);

  if (tags.length === 0) return null;

  return (
    <CheckboxGroup
      aria-label="مجموعه‌های ویژه"
      className="pb-2"
      isDisabled={pending}
      name="promo-tag"
      onChange={(tag) => commit({ patch: { tag }, type: "filters" })}
      value={filters.tag}
    >
      {/* The group lays its children out in a column; the chips sit in a row of their own. On a phone
          the row scrolls sideways, so the products start one row down instead of three (owner
          decision 2026-12-09); from `lg` it wraps. The vertical padding keeps the focus indicator clear of
          the scroll clip. */}
      <div className="hide-scrollbar flex gap-2 overflow-x-auto py-1 lg:flex-wrap lg:overflow-visible">
        {tags.map((tag) => (
          <div key={tag.slug} className="shrink-0">
            <TagChip title={tag.title} value={tag.slug} />
          </div>
        ))}
      </div>
    </CheckboxGroup>
  );
}
