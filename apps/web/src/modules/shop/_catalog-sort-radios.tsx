"use client";

import { Label, Radio, RadioGroup } from "@heroui/react";

import { catalogSortOptions } from "./_catalog-query";

type CatalogSort = (typeof catalogSortOptions)[number]["value"];

export type CatalogSortRadiosProps = {
  isDisabled: boolean;
  onSelect: (sort: CatalogSort) => void;
  value: CatalogSort;
};

/** The sort choices of the mobile sort sheet. */
export function CatalogSortRadios({ isDisabled, onSelect, value }: CatalogSortRadiosProps) {
  return (
    <RadioGroup
      aria-label="مرتب‌سازی"
      data-base-ui-swipe-ignore
      isDisabled={isDisabled}
      onChange={(next) => {
        const option = catalogSortOptions.find((item) => item.value === next);

        if (option) onSelect(option.value);
      }}
      value={value}
    >
      {catalogSortOptions.map((option) => (
        <Radio key={option.value} value={option.value}>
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
