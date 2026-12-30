"use client";

import type { ReactNode } from "react";

import { useRouter } from "next/navigation";
import { createContext, use, useOptimistic, useRef, useTransition } from "react";

import type { CatalogState } from "./_state.util";

import { findShown, focusSelector, isShown, resultsHeadingSelector } from "./_focus-return.util";
import { catalogHref } from "./_state.util";

type LeftFocus = {
  /** The address that the press leads to. */
  href: string;
  /** Another page of the results: the focus goes to their heading, also from a control that is still there. */
  isNewPage: boolean;
  selector: string;
};

type ListingNavigation = {
  /** Gives the focus back once the results of this address are on the screen. */
  arrive: (href: string) => void;
  /** The state of the last press while its results load. */
  asked: CatalogState | null;
  go: (next: CatalogState, options: { isNewPage: boolean }) => void;
  pending: boolean;
};

const ListingNavigationContext = createContext<ListingNavigation | null>(null);

/**
 * Lives in the layout of the listing, so one press shows in the filter panel and in the results alike. The address is the
 * only store: a press goes to the next address, and a further press before the answer builds on it and replaces it.
 */
export function ListingNavigationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [asked, showAsked] = useOptimistic<CatalogState | null>(null);
  const left = useRef<LeftFocus | null>(null);

  const go: ListingNavigation["go"] = (next, { isNewPage }) => {
    const href = catalogHref(next);

    left.current = { href, isNewPage, selector: isNewPage ? resultsHeadingSelector : focusSelector(document.activeElement) };
    startTransition(() => {
      showAsked(next);
      // Another page of the results starts at its first product. Any other change stays where the visitor pressed.
      router.push(href, { scroll: isNewPage });
    });
  };
  // The first filter leads from a stored page to `/shop/results`, where the results and their controls are new ones.
  const arrive: ListingNavigation["arrive"] = (href) => {
    const { current } = left;

    if (current?.href !== href) return;
    left.current = null;
    const { activeElement } = document;

    if (!current.isNewPage && activeElement && activeElement !== document.body && isShown(activeElement)) return;
    (findShown(current.selector) ?? findShown(resultsHeadingSelector))?.focus({ preventScroll: true });
  };

  return <ListingNavigationContext value={{ arrive, asked, go, pending }}>{children}</ListingNavigationContext>;
}

export function useListingNavigation(): ListingNavigation {
  const value = use(ListingNavigationContext);

  if (!value) throw new Error("ListingNavigationProvider is required");

  return value;
}
