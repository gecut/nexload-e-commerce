"use client";

import { createContext, use, useLayoutEffect, useState } from "react";

type Left = {
  focus: string | null;
  /** The address that the press leads to. */
  href: string;
  panelScroll: number;
};

/** What a visitor set up in the listing beside the filters themselves. */
export type ListingPlace = {
  isFoldOpen: (name: string) => boolean | undefined;
  leave: (left: Left) => void;
  setFold: (name: string, isOpen: boolean) => void;
  /** Where the visitor was at the press that led to this address, once. */
  takeLeft: (href: string) => Left | null;
};

export function createListingPlace(): ListingPlace {
  const folds = new Map<string, boolean>();
  let last: Left | null = null;

  return {
    isFoldOpen: (name) => folds.get(name),
    leave: (left) => {
      last = left;
    },
    setFold: (name, isOpen) => {
      folds.set(name, isOpen);
    },
    takeLeft: (href) => {
      const left = last?.href === href ? last : null;

      if (left) last = null;

      return left;
    },
  };
}

export const ListingPlaceContext = createContext<ListingPlace | null>(null);

export const filterPanelSelector = "[data-filter-panel]";

/** A selector that finds the same control in the next page: a choice by its name and value, a button by its focus key. */
export function focusSelector(element: Element | null): string | null {
  if (element instanceof HTMLInputElement && element.name) {
    return `input[name="${CSS.escape(element.name)}"][value="${CSS.escape(element.value)}"]`;
  }
  const key = element instanceof HTMLElement ? element.dataset.focusKey : undefined;

  return key ? `[data-focus-key="${CSS.escape(key)}"]` : null;
}

/**
 * The first filter leads from a stored page to `/shop/results`, which is another page with controls of its own. The focus
 * and the scroll position of the filter panel move along, so nobody loses their place in the list of brands.
 */
export function useListingPlace(href: string): (destination: string) => void {
  const place = use(ListingPlaceContext);

  useLayoutEffect(() => {
    const left = place?.takeLeft(href);

    if (!left) return;
    // Still on the same page: its controls kept everything.
    if (document.activeElement !== null && document.activeElement !== document.body) return;
    const panel = document.querySelector(filterPanelSelector);

    if (panel) panel.scrollTop = left.panelScroll;
    if (left.focus) document.querySelector<HTMLElement>(left.focus)?.focus({ preventScroll: true });
  }, [href, place]);

  return (destination) => {
    place?.leave({
      focus: focusSelector(document.activeElement),
      href: destination,
      panelScroll: document.querySelector(filterPanelSelector)?.scrollTop ?? 0,
    });
  };
}

/** Whether a fold of the panel is open. Without a listing around it, for example in the sheet of a phone, it forgets. */
export function useFold(name: string, defaultOpen: boolean): [isOpen: boolean, toggle: () => void] {
  const place = use(ListingPlaceContext);
  const [isOpen, setOpen] = useState(() => place?.isFoldOpen(name) ?? defaultOpen);

  return [isOpen, () => {
    place?.setFold(name, !isOpen);
    setOpen(!isOpen);
  }];
}
