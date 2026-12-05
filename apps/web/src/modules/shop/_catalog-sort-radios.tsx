"use client";

import { Label, Radio, RadioGroup } from "@heroui/react";

import { type CatalogSort, catalogSortOptions } from "./_catalog-query";

export type CatalogSortRadiosProps = {
  isDisabled: boolean;
  /** The focused choice moved, for example with an arrow key. Not yet a choice. */
  onFocusChange: (sort: CatalogSort) => void;
  /** The customer chose a sort: a click, which pointer, keyboard (Space) and assistive technology all fire. */
  onCommit: (sort: CatalogSort) => void;
  value: CatalogSort;
};

/**
 * The sort choices of the mobile sort sheet. Arrow keys move the checked
 * option without applying it, so a keyboard user can reach any option
 * before choosing.
 */
export function CatalogSortRadios({ isDisabled, onCommit, onFocusChange, value }: CatalogSortRadiosProps) {
  return (
    <RadioGroup
      aria-label="مرتب‌سازی"
      data-base-ui-swipe-ignore
      isDisabled={isDisabled}
      onChange={(next) => {
        const option = catalogSortOptions.find((item) => item.value === next);

        if (option) onFocusChange(option.value);
      }}
      value={value}
    >
      {catalogSortOptions.map((option) => (
        <Radio
          key={option.value}
          onClick={() => {
            if (!isDisabled) onCommit(option.value);
          }}
          value={option.value}
        >
          <Radio.Content className="min-h-control-sm w-full">
            <Radio.Control>
              <Radio.Indicator />
            </Radio.Control>
            <Label>{option.label}</Label>
          </Radio.Content>
        </Radio>
      ))}
    </RadioGroup>
  );
}
