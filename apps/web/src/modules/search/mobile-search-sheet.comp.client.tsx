"use client";

import type { FormEvent, KeyboardEvent, MouseEvent } from "react";

import { cn } from "@heroui/styles";
import { useMediaQuery } from "@reactuses/core/useMediaQuery";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FocusScope, useIsSSR } from "react-aria";
import { createPortal } from "react-dom";

import { catalogResultsHref } from "@/shared/lib";
import { useOverlay } from "@/shared/ui";

import type { SearchCategory } from "./_category-tiles.comp";

import { SearchAnnouncement, SearchBody } from "./_body.comp.client";
import {
  restoresFocusOnClose,
  type SheetClosedBy,
  type SheetOpenedBy,
} from "./_close-focus.util";
import { handOffFocus } from "./_focus-handoff.util";
import {
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
} from "./_recent-searches.util";
import { SearchSheetField } from "./_sheet-field.comp.client";
import {
  swallowGhostClick,
  useSheetTrigger,
} from "./_sheet-trigger.hook.client";
import { SearchSheetView } from "./_sheet-view.comp.client";
import { sheetViewOf } from "./_sheet-view.util";
import { useSuggestions } from "./_suggestions.hook.client";

export type MobileSearchSheetProps = {
  categories: readonly SearchCategory[];
  /** The address of the page, or `null` while it is not known yet. */
  pathname: string | null;
};

// The body mounts as the sheet opens and stays through the 160ms exit (`.search-sheet` in globals.css).
const EXIT_MS = 160;

/**
 * The full-screen search below `lg`. It stays mounted while closed (transparent, `aria-hidden`, out
 * of the Tab order, never `inert`), so a tap on the header's search button can focus its input
 * inside the same gesture and iOS opens the keyboard. While open, focus stays inside it; Esc, the back
 * arrow and the phone's Back button close it. Focus goes back to the header field only after a
 * keyboard or screen-reader close (`restoresFocusOnClose`): after a tap it would reopen the keyboard.
 */
export function MobileSearchSheet({ categories, pathname }: MobileSearchSheetProps) {
  const router = useRouter();
  const isSSR = useIsSSR();
  const isDesktop = useMediaQuery("(min-width: 1024px)", false);
  const { closeOverlay, isOpen, openOverlay } = useOverlay();
  const open = isOpen("search");
  const sheetRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const restoringRef = useRef(false);
  const leavingRef = useRef(false);
  const openedOnRef = useRef(pathname);
  const openedByRef = useRef<SheetOpenedBy>("pointer");
  // Set by the sheet's own closes; anything else that closes it (the Back button) leaves it null.
  const closedByRef = useRef<null | SheetClosedBy>(null);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [bodyShown, setBodyShown] = useState(false);
  const state = useSuggestions(query, 8);

  if (open && !bodyShown) setBodyShown(true);

  useSheetTrigger({
    onTrigger: (trigger, { by, guardGhostClick }) => {
      const input = inputRef.current;
      const sheet = sheetRef.current;

      if (open || input === null || sheet === null) return;

      triggerRef.current = trigger;
      leavingRef.current = false;
      openedByRef.current = by;
      closedByRef.current = null;
      openedOnRef.current = pathname;
      setRecent(readRecentSearches());
      setQuery(trigger instanceof HTMLInputElement ? trigger.value : "");
      // The sheet grows out of what opened it (`.search-sheet` in globals.css).
      const origin = trigger.getBoundingClientRect();
      sheet.style.setProperty(
        "--sheet-origin",
        `${origin.left + origin.width / 2}px ${origin.top + origin.height / 2}px`,
      );
      openOverlay("search");
      // Synchronous, inside the tap: no frame or timer before focus(), or iOS drops the keyboard.
      handOffFocus(trigger, input);
      if (guardGhostClick) swallowGhostClick(sheet);
    },
    restoringRef,
  });

  // The body leaves with the sheet: it unmounts once the exit is over, so nothing in it stays focusable.
  useEffect(() => {
    if (open || !bodyShown) return;

    const timer = setTimeout(() => setBodyShown(false), EXIT_MS);

    return () => clearTimeout(timer);
  }, [open, bodyShown]);

  // Closed: focus goes back to the header field after a keyboard close; after a tap, or when a link
  // or a search is taking the visitor away, it leaves the input instead.
  useEffect(() => {
    const trigger = triggerRef.current;
    const sheet = sheetRef.current;
    const closedBy = closedByRef.current ?? "history";

    if (
      open ||
      trigger === null ||
      sheet === null ||
      !sheet.contains(document.activeElement)
    )
      return;

    if (
      leavingRef.current ||
      pathname !== openedOnRef.current ||
      !restoresFocusOnClose(openedByRef.current, closedBy)
    ) {
      inputRef.current?.blur();

      return;
    }

    restoringRef.current = true;
    trigger.focus({ preventScroll: true });
    restoringRef.current = false;
  }, [open, pathname]);

  // From `lg` the header has no trigger and the sheet is hidden: never leave it open behind the page.
  useEffect(() => {
    if (isDesktop && open) closeOverlay();
  }, [closeOverlay, isDesktop, open]);

  const close = (by: SheetClosedBy) => {
    closedByRef.current = by;
    closeOverlay();
  };

  const leave = () => {
    leavingRef.current = true;
    inputRef.current?.blur();
    closeOverlay({ isNavigating: true });
  };

  const onKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape" || event.nativeEvent.isComposing || !open)
      return;

    // Stopped here: the field would clear itself first, and the overlay provider would close again.
    event.preventDefault();
    event.stopPropagation();
    close("keyboard");
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const term = query.trim();

    addRecentSearch(term);
    leave();
    router.push(term === "" ? "/shop" : catalogResultsHref({ q: term }));
  };

  // Rows, tiles and the see-all link are links: following one closes the sheet, and a row also saves the query.
  const onBodyClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as Element;

    if (target.closest("a[href]") === null) return;
    if (target.closest('[role="option"]') !== null) addRecentSearch(query);

    leave();
  };

  // The first finger drag over the list closes the keyboard, so the whole list can be read.
  const onBodyTouchMove = () => {
    if (document.activeElement === inputRef.current) inputRef.current?.blur();
  };

  const sheet = (
    <>
      <SearchAnnouncement query={query} state={state} />
      <div
        ref={sheetRef}
        aria-hidden={open ? undefined : true}
        aria-label="جست‌وجو در محصولات"
        aria-modal={open || undefined}
        className={cn(
          "search-sheet bg-surface z-drawer fixed inset-0 flex flex-col lg:hidden",
          !open && "pointer-events-none",
        )}
        data-open={open || undefined}
        data-search-sheet=""
        onKeyDownCapture={onKeyDownCapture}
        role="dialog"
      >
        <div className="search-sheet__lift flex min-h-0 flex-1 flex-col">
          <FocusScope contain={open}>
            <SearchSheetField
              inputRef={inputRef}
              onClose={close}
              onQueryChange={setQuery}
              onSubmit={onSubmit}
              open={open}
              query={query}
            />
            {bodyShown ? (
              <div
                className="search-sheet__body min-h-0 flex-1 overflow-y-auto overscroll-contain"
                onClickCapture={onBodyClickCapture}
                onTouchMove={onBodyTouchMove}
              >
                <SearchSheetView view={sheetViewOf(state)}>
                  <SearchBody
                    categories={categories}
                    onClearRecent={() => {
                      clearRecentSearches();
                      setRecent([]);
                      inputRef.current?.focus();
                    }}
                    onPickRecent={(term) => {
                      setQuery(term);
                      inputRef.current?.focus();
                    }}
                    query={query}
                    recent={recent}
                    state={state}
                    variant="sheet"
                  />
                </SearchSheetView>
              </div>
            ) : null}
          </FocusScope>
        </div>
      </div>
    </>
  );

  // The server and hydration render it in place (the header bar puts it outside `<header>`); after
  // that it moves to `<body>`, out of any transformed ancestor and stacking context.
  return isSSR ? sheet : createPortal(sheet, document.body);
}
