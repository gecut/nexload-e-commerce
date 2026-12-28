"use client";

import { useRef, useState } from "react";

import { DrawerSheet } from "@/shared/ui";

import type { CatalogDrawerProps } from "./_drawer.types";
import type { CatalogSort } from "./_sort-options.constants";

import { useCatalogCommands, useCatalogStatus } from "./_context.hook.client";
import { CatalogSortRadios } from "./_sort-radios.comp.client";

export function CatalogSortDrawer({ close, open, finish }: CatalogDrawerProps) {
  const { filters, pending } = useCatalogStatus();
  const { commit } = useCatalogCommands();
  // The checked option follows arrow keys, but only an explicit choice
  // (a click) applies it. Dismissing the sheet discards it,
  // as the filter sheets discard an unapplied draft.
  const [focused, setFocused] = useState(filters.sort);
  const chosen = useRef<CatalogSort | null>(null);
  const complete = (nextOpen: boolean) => {
    if (!nextOpen && chosen.current !== null) {
      const sort = chosen.current;
      chosen.current = null;
      if (sort !== filters.sort) commit({ type: "sort", sort });
    }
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
        isDisabled={pending}
        onFocusChange={setFocused}
        onCommit={(sort) => {
          setFocused(sort);
          chosen.current = sort;
          close();
        }}
        value={focused}
      />
    </DrawerSheet>
  );
}
