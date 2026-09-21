"use client";

import { Label, Radio, RadioGroup } from "@heroui/react";

import type { AwaitedCatalogFacets } from "./types";

type CatalogCategoryFieldProps = {
  categories: AwaitedCatalogFacets["categories"];
  category?: string | null;
  onChange?: (category: string | null) => void;
  disabled?: boolean;
};
export function CatalogCategoryField({ categories, category, onChange = () => undefined, disabled }: CatalogCategoryFieldProps) {
  return (
    <RadioGroup aria-label="دسته‌بندی محصولات" data-base-ui-swipe-ignore isDisabled={disabled} name="category" onChange={(value) => onChange(value || null)} value={category ?? ""} variant="secondary">
      <Label>دسته‌بندی</Label>
      <Radio className="min-h-11" value=""><Radio.Control><Radio.Indicator /></Radio.Control><Label>همه دسته‌ها</Label></Radio>
      {categories.map((item) => (
        <Radio key={item.slug} className="min-h-11" value={item.slug}>
          <Radio.Control><Radio.Indicator /></Radio.Control><Label className="wrap-anywhere">{item.title}</Label>
        </Radio>
      ))}
    </RadioGroup>
  );
}
