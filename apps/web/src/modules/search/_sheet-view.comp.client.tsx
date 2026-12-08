"use client";

import type { ReactNode } from "react";

import { useState } from "react";

import type { SheetView } from "./_sheet-view.util";

export type SearchSheetViewProps = { children: ReactNode; view: SheetView };

/**
 * One view of the sheet's body. A new `view` remounts the content, and `.search-sheet__view`
 * fades it in over 120ms. Only a later idle ↔ results swap fades: the first view enters with the
 * body, so the open is one entrance, not two.
 */
export function SearchSheetView({ children, view }: SearchSheetViewProps) {
  const [firstView] = useState(view);
  const [swapped, setSwapped] = useState(false);

  if (!swapped && view !== firstView) setSwapped(true);

  return (
    <div
      key={view}
      className="search-sheet__view"
      data-swapped={swapped || undefined}
    >
      {children}
    </div>
  );
}
