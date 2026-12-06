import { type CatalogSort, catalogSortOptions } from "./_sort-options.constants";

export type CatalogSortHandlerOptions = {
  isDisabled: boolean;
  onCommit: (sort: CatalogSort) => void;
  onFocusChange: (sort: CatalogSort) => void;
};

/**
 * The commit contract of the sort radios. A click commits; pointer, Space
 * (the radio fires a click for it) and assistive technology all click. Enter
 * fires no click, so it commits here. Arrow keys only move the focused choice
 * through the group's change.
 */
export function catalogSortHandlers({ isDisabled, onCommit, onFocusChange }: CatalogSortHandlerOptions) {
  return {
    groupChange(next: string) {
      const option = catalogSortOptions.find((item) => item.value === next);

      if (option) onFocusChange(option.value);
    },
    optionClick(sort: CatalogSort) {
      if (!isDisabled) onCommit(sort);
    },
    optionKeyDown(sort: CatalogSort, event: { key: string; preventDefault(): void }) {
      if (isDisabled || event.key !== "Enter") return;
      event.preventDefault();
      onCommit(sort);
    },
  };
}
