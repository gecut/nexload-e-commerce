"use client";

import { Label, Radio, RadioGroup } from "@heroui/react";

import { catalogSortOptions } from "./_catalog-query";

type CatalogSort = (typeof catalogSortOptions)[number]["value"];

export type CatalogSortRadiosProps = {
  isDisabled: boolean;
  /** The focused choice moved, for example with an arrow key. Not yet a choice. */
  onChange: (sort: CatalogSort) => void;
  /** The customer chose a sort: a press on an option, or Enter or Space on the focused one. */
  onCommit: (sort: CatalogSort) => void;
  value: CatalogSort;
};

const commitKeys = new Set(["Enter", " "]);

/**
 * The sort choices of the mobile sort sheet. Arrow keys move the checked
 * option without applying it, so a keyboard user can reach any option
 * before choosing.
 */
export function CatalogSortRadios({ isDisabled, onChange, onCommit, value }: CatalogSortRadiosProps) {
  return (
    <RadioGroup
      aria-label="مرتب‌سازی"
      data-base-ui-swipe-ignore
      isDisabled={isDisabled}
      onChange={(next) => {
        const option = catalogSortOptions.find((item) => item.value === next);

        if (option) onChange(option.value);
      }}
      value={value}
    >
      {catalogSortOptions.map((option) => (
        <Radio
          key={option.value}
          onKeyDown={(event) => {
            if (isDisabled || !commitKeys.has(event.key)) return;
            event.preventDefault();
            onCommit(option.value);
          }}
          onPointerUp={() => {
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
