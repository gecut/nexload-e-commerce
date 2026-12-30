"use client";

import { createContext, use, useLayoutEffect, useState } from "react";

type Left = {
  focus: string | null;
  /** The page of the results changed: the focus goes to their heading, also from a control that is still there. */
  isNewPage: boolean;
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

const resultsHeadingSelector = '[data-focus-key="results"]';
const filterPanelSelector = "[data-filter-panel]";

const isShown = (element: Element) => element.getClientRects().length > 0;

/** Next.js keeps the page before in the document, hidden, so a selector can find a control twice. */
function findShown(selector: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(selector)].find(isShown);
}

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
export function useListingPlace(href: string): (destination: string, isNewPage: boolean) => void {
  const place = use(ListingPlaceContext);

  useLayoutEffect(() => {
    const left = place?.takeLeft(href);

    if (!left) return;
    // Still in the same document part: its controls kept everything.
    if (!left.isNewPage && document.activeElement && document.activeElement !== document.body && isShown(document.activeElement)) return;
    const panel = findShown(filterPanelSelector);

    if (panel) panel.scrollTop = left.panelScroll;
    if (left.focus) findShown(left.focus)?.focus({ preventScroll: true });
  }, [href, place]);

  return (destination, isNewPage) => {
    place?.leave({
      focus: isNewPage ? resultsHeadingSelector : focusSelector(document.activeElement),
      href: destination,
      isNewPage,
      panelScroll: findShown(filterPanelSelector)?.scrollTop ?? 0,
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
