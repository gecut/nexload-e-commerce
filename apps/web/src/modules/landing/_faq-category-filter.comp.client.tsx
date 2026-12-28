"use client";

import { cn, ToggleButton, ToggleButtonGroup } from "@heroui/react";

export type FaqCategoryFilterProps = {
  categories: ReadonlyArray<{ id: string; label: string }>;
  onChange: (categoryId: string) => void;
  value: string;
};

/**
 * One-of-many category chips that filter the FAQ list. A single-selection
 * toggle group, not tabs: the filtered list sits in another column, so there
 * is no tab panel for a tab to control. The row starts at the start edge: a centred row that overflows on a phone
 * would cut its first chip where no scroll reaches it.
 */
export function FaqCategoryFilter({
  categories,
  onChange,
  value,
}: FaqCategoryFilterProps) {
  return (
    <ToggleButtonGroup
      aria-label="دسته‌بندی موضوعی پرسش‌ها"
      className="hide-scrollbar -mx-1 flex w-auto justify-start gap-2 overflow-x-auto px-1 py-1 sm:flex-wrap"
      disallowEmptySelection
      isDetached
      onSelectionChange={(keys) => {
        const [next] = keys;

        if (next !== undefined) onChange(String(next));
      }}
      selectedKeys={[value]}
      selectionMode="single"
    >
      {categories.map((cat) => (
        <ToggleButton
          key={cat.id}
          className={cn(
            // Soft chips (spec §1.3): a surface-secondary fill, one step darker on hover; the selected chip is accent.
            "bg-surface-secondary text-muted type-label duration-fast min-h-control-sm rounded-soft h-auto w-auto shrink-0 px-4 py-2 transition",
            "data-[hovered=true]:not-data-[selected=true]:bg-surface-tertiary data-[hovered=true]:not-data-[selected=true]:text-foreground",
            "data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground",
          )}
          id={cat.id}
        >
          {cat.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
