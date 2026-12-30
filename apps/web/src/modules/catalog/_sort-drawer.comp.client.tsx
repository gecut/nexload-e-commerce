"use client";

import { DrawerSheet } from "@/shared/ui";

import type { CatalogDrawerProps } from "./_drawer.types";

import { CatalogSortRadios } from "./_sort-radios.comp.client";
import { useCatalogSort } from "./sort.feature.client";

export function CatalogSortDrawer({ close, open, finish }: CatalogDrawerProps) {
  // The checked option follows arrow keys, but only an explicit choice
  // (a click) applies it. Dismissing the sheet discards it,
  // as the filter sheets discard an unapplied draft.
  const { apply, choose, move, value } = useCatalogSort();
  const complete = (nextOpen: boolean) => {
    if (!nextOpen) apply();
    finish(nextOpen);
  };

  return (
    <DrawerSheet
      onOpenChange={(open) => {
        if (!open) close();
      }}
      onOpenChangeComplete={complete}
      open={open}
      title="مرتب‌سازی"
    >
      <CatalogSortRadios
        onFocusChange={move}
        onCommit={(sort) => {
          choose(sort);
          close();
        }}
        value={value}
      />
    </DrawerSheet>
  );
}
