"use client";

import { Checkbox, CheckboxGroup, Chip, Label } from "@heroui/react";

import type { AwaitedCatalogFacets } from "./types";

type CatalogTagFieldsProps = { tags: AwaitedCatalogFacets["tags"]; selectedTags: string[]; onChange?: (tags: string[]) => void; disabled?: boolean };
export function CatalogTagFields({ tags, selectedTags, onChange = () => undefined, disabled }: CatalogTagFieldsProps) {
  if (tags.length === 0) return <p className="text-muted text-sm leading-relaxed">ویژگی‌ای برای فیلتر کردن موجود نیست.</p>;
  return (
    <CheckboxGroup data-base-ui-swipe-ignore isDisabled={disabled} name="tag" onChange={onChange} value={selectedTags} variant="secondary">
      <Label>ویژگی‌ها</Label>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <Checkbox key={tag.slug} className="min-h-11 max-w-full" value={tag.slug}>
            {({ isSelected }) => <Checkbox.Content>
              <Checkbox.Control className="sr-only"><Checkbox.Indicator /></Checkbox.Control>
              <Chip className="max-w-full px-3 py-2 text-sm" color={isSelected ? "accent" : "default"} variant={isSelected ? "soft" : "secondary"}>
                <Chip.Label className="wrap-anywhere whitespace-normal">{tag.title}</Chip.Label>
              </Chip>
            </Checkbox.Content>}
          </Checkbox>
        ))}
      </div>
    </CheckboxGroup>
  );
}
