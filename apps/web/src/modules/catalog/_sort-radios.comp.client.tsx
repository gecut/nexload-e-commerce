"use client";

import { Label, Radio, RadioGroup } from "@heroui/react";

import { catalogSortHandlers } from "./_sort-handlers.util";
import { type CatalogSort, catalogSortOptions } from "./_sort-options.constants";

export type CatalogSortRadiosProps = {
  isDisabled: boolean;
  /** The focused choice moved, for example with an arrow key. Not yet a choice. */
  onFocusChange: (sort: CatalogSort) => void;
  /** The customer chose a sort: a click (pointer, Space, assistive technology) or Enter. */
  onCommit: (sort: CatalogSort) => void;
  value: CatalogSort;
};

/**
 * The sort choices of the mobile sort sheet. Arrow keys move the checked
 * option without applying it, so a keyboard user can reach any option
 * before choosing.
 */
export function CatalogSortRadios({ isDisabled, onCommit, onFocusChange, value }: CatalogSortRadiosProps) {
  const handlers = catalogSortHandlers({ isDisabled, onCommit, onFocusChange });

  return (
    <RadioGroup
      aria-label="مرتب‌سازی"
      data-base-ui-swipe-ignore
      isDisabled={isDisabled}
      onChange={handlers.groupChange}
      value={value}
    >
      {catalogSortOptions.map((option) => (
        <Radio
          key={option.value}
          onClick={() => handlers.optionClick(option.value)}
          onKeyDown={(event) => handlers.optionKeyDown(option.value, event)}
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
