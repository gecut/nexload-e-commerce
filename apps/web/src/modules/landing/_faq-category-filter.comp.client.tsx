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
 * is no tab panel for a tab to control.
 */
export function FaqCategoryFilter({
  categories,
  onChange,
  value,
}: FaqCategoryFilterProps) {
  return (
    <ToggleButtonGroup
      aria-label="دسته‌بندی موضوعی پرسش‌ها"
      className="hide-scrollbar -mx-1 flex w-auto gap-2 overflow-x-auto px-1 py-1 sm:flex-wrap"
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
            "border-border/80 bg-surface text-muted type-label duration-fast min-h-control-sm h-auto w-auto shrink-0 rounded-full border px-4 py-2 transition",
            "data-[hovered=true]:not-data-[selected=true]:border-border data-[hovered=true]:not-data-[selected=true]:text-foreground",
            "data-[selected=true]:border-accent data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground data-[selected=true]:shadow-surface",
          )}
          id={cat.id}
        >
          {cat.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
