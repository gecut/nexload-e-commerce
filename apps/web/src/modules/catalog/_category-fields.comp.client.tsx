"use client";

import { Label, Radio, RadioGroup } from "@heroui/react";

import { categoryTree } from "@/shared/lib";

import type { AwaitedCatalogFacets } from "./awaited.types";

import { FilterFold } from "./_filter-fold.comp.client";

type CatalogCategoryFieldsProps = {
  categories: AwaitedCatalogFacets["categories"];
  disabled?: boolean;
  onChange: (category: null | string) => void;
  /** The selected category slug; null is the whole shop. */
  value: null | string;
};

// The empty value stands for "every category": a radio needs a string.
const allValue = "";

/**
 * The category filter beside price and features (owner decision 2026-12-08): one choice from the
 * two-level tree. A parent lists its children indented under it, so «کلاه زمستانی» and
 * «کلاه زنانه زمستانی» read as one family. The tree is folded by default and opens only when the
 * visitor asks; the folded row names the current choice.
 */
export function CatalogCategoryFields({ categories, disabled, onChange, value }: CatalogCategoryFieldsProps) {
  if (categories.length === 0) return null;

  const tree = categoryTree(categories);
  const current = categories.find((category) => category.slug === value)?.title ?? "همهٔ دسته‌ها";

  return (
    <FilterFold label={current}>
      <CategoryTree disabled={disabled} onChange={onChange} tree={tree} value={value} />
    </FilterFold>
  );
}

function CategoryTree({
  disabled,
  onChange,
  tree,
  value,
}: Pick<CatalogCategoryFieldsProps, "disabled" | "onChange" | "value"> & {
  tree: ReturnType<typeof categoryTree<CatalogCategoryFieldsProps["categories"][number]>>;
}) {
  return (
    <RadioGroup
      aria-label="دسته‌بندی"
      className="gap-1"
      data-base-ui-swipe-ignore
      isDisabled={disabled}
      name="category"
      onChange={(next) => onChange(next === allValue ? null : next)}
      value={value ?? allValue}
    >
      <CategoryRadio label="همهٔ دسته‌ها" value={allValue} />
      {tree.map((parent) => (
        <div key={parent.slug} className="flex flex-col gap-1">
          <CategoryRadio label={parent.title} strong value={parent.slug} />
          {parent.children.length > 0 ? (
            <div className="flex flex-col gap-1 ps-7">
              {parent.children.map((child) => (
                <CategoryRadio key={child.slug} label={child.title} value={child.slug} />
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </RadioGroup>
  );
}

function CategoryRadio({ label, strong = false, value }: { label: string; strong?: boolean; value: string }) {
  return (
    <Radio value={value}>
      <Radio.Content className="min-h-control-sm w-full">
        <Radio.Control>
          <Radio.Indicator />
        </Radio.Control>
        <Label className={strong ? "font-semibold" : undefined}>{label}</Label>
      </Radio.Content>
    </Radio>
  );
}
