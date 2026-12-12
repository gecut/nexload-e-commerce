"use client";

import type { FocusEvent, FormEvent, KeyboardEvent, MouseEvent } from "react";

import { SearchField } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Autocomplete } from "react-aria-components";
import { match, P } from "ts-pattern";

import type { SearchCategory } from "./_category-tiles.comp";
import type { SuggestionState } from "./_suggestions.util";

import { SearchAnnouncement, SearchBody } from "./_body.comp.client";
import {
  closedPanel,
  dismissToField,
  nextPanel,
  type PanelEvent,
} from "./_panel.util";
import {
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
} from "./_recent-searches.util";
import { useSearchShortcut } from "./_shortcut.hook.client";
import { useSuggestions } from "./_suggestions.hook.client";
import { isVisible } from "./_visibility.util";

export type DesktopSearchProps = {
  categories: readonly SearchCategory[];
};

// Mirrors SearchBody: a load that has nothing listed yet still shows the idle body.
const viewOf = (state: SuggestionState) =>
  match(state)
    .with({ status: "idle" }, () => "idle" as const)
    .with({ status: "loading" }, ({ previous }) =>
      previous.length === 0 ? ("idle" as const) : ("results" as const),
    )
    .with(
      { status: P.union("ready", "empty", "error") },
      () => "results" as const,
    )
    .exhaustive();

// Flat, like the account button beside it: a soft fill, no edge and no focus halo, in every state. The
// fill is the boundary (surface-secondary on the white bar, white over the blue home hero), so
// focus changes nothing around the field: the caret, the widening and the panel show it. The `!`
// beats HeroUI's own hover and focus-within rules, which draw the field edge and a 2px halo.
// Same tone as the account button beside it: surface-secondary on the white bar; over the blue hero
// a faint glass (white at 10% over a blur), so the field still separates from the ground.
const groupClassName =
  "header-search__field pointer-events-auto h-control! w-full rounded-soft border-0! [box-shadow:none]! bg-surface-secondary! group-data-[on-hero=true]/header:bg-white/10! group-data-[on-hero=true]/header:backdrop-blur-md";

/**
 * The desktop header search: a real GET form to `/shop` (it works before hydration and without
 * JavaScript) whose field opens a suggestion panel under it. React Aria's `Autocomplete` gives the
 * field virtual focus over the panel's list, so ↑/↓ move through the rows while typing continues.
 *
 * Enter on a row opens the product; Enter with no active row searches the shop. The first Esc
 * closes the panel and the second clears the field. The panel only animates when a pointer opened
 * it: `/`, ⌘K, Ctrl+K, Tab and typing open it instantly.
 */
export function DesktopSearch({ categories }: DesktopSearchProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState(closedPanel);
  const [recent, setRecent] = useState<string[]>([]);
  const state = useSuggestions(query, 6);
  const view = viewOf(state);
  const isOpen =
    panel.open &&
    (view === "results" || recent.length > 0 || categories.length > 0);

  // Whether it opens, and with or without motion, is decided in `nextPanel`.
  const send = (event: PanelEvent) => {
    if (!panel.open) setRecent(readRecentSearches());
    setPanel((current) => nextPanel(current, event));
  };

  // A press ends wherever the pointer is released, so a later Tab or shortcut focus is never read as a pointer focus.
  useEffect(() => {
    const release = () =>
      setPanel((current) => nextPanel(current, { type: "pointer-up" }));

    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);

    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, []);

  // Below `lg` the field is hidden: the shortcut then reports failure and the browser keeps the key.
  useSearchShortcut(() => {
    const input = inputRef.current;

    if (input === null || !isVisible(input)) return false;

    send({ type: "shortcut" });
    input.focus();

    if (document.activeElement !== input) {
      send({ type: "leave" });

      return false;
    }

    input.select();

    return true;
  });

  const onKeyDownCapture = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Escape" && isOpen) {
      // Stopped here, so the field keeps its text: only a second Esc clears it.
      event.preventDefault();
      event.stopPropagation();
      dismissToField(() => inputRef.current?.focus(), send);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      send({ type: "keyboard" });
    }
  };

  const onBlur = (event: FocusEvent<HTMLFormElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget))
      send({ type: "leave" });
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const term = query.trim();

    addRecentSearch(term);
    send({ type: "dismiss" });
    router.push(term === "" ? "/shop" : `/shop?q=${encodeURIComponent(term)}`);
  };

  // Rows and tiles are links: following one closes the panel, and a suggestion also saves the query.
  const onPanelClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as Element;

    if (target.closest("a[href]") === null) return;
    if (target.closest('[role="option"]') !== null) addRecentSearch(query);

    send({ type: "leave" });
  };

  return (
    // The slot keeps the compact width in the bar; the form inside it is laid out at the wide width
    // and anchored to the slot's inline end, so widening is a clip and a shift, never a reflow.
    <div className="header-search h-control relative hidden lg:block">
      <form
        action="/shop"
        className="group/search pointer-events-none absolute inset-y-0 end-0"
        data-instant={panel.instant || undefined}
        method="get"
        onBlur={onBlur}
        onKeyDownCapture={onKeyDownCapture}
        onSubmit={onSubmit}
        role="search"
      >
        <Autocomplete
          disableAutoFocusFirst
          inputValue={query}
          onInputChange={(value) => {
            setQuery(value);
            // Typing reopens a closed panel; the second Esc empties the field and leaves it closed.
            if (value !== "") send({ type: "keyboard" });
          }}
        >
          <SearchField
            aria-label="جست‌وجو در محصولات"
            className="w-full"
            name="q"
          >
            <SearchField.Group className={groupClassName}>
              <SearchField.SearchIcon className="header-search__shift text-muted group-data-[on-hero=true]/header:text-accent-foreground ms-4 size-5 shrink-0 group-data-[on-hero=true]/header:opacity-80" />
              <SearchField.Input
                ref={inputRef}
                aria-expanded={isOpen}
                aria-keyshortcuts="/ Control+K Meta+K"
                className="header-search__shift type-body placeholder:text-muted group-data-[on-hero=true]/header:text-accent-foreground group-data-[on-hero=true]/header:placeholder:text-accent-foreground h-full min-w-0 px-3 group-data-[on-hero=true]/header:placeholder:opacity-75"
                onClick={() => send({ type: "pointer-click" })}
                onFocus={() => send({ type: "focus" })}
                onPointerDown={() => send({ type: "pointer-down" })}
                placeholder="جست‌وجو در محصولات"
                role="combobox"
              />
            </SearchField.Group>
          </SearchField>
          <div
            className="search-panel rounded-surface bg-surface shadow-overlay pointer-events-auto absolute inset-x-0 top-full z-10 mt-2 overflow-y-auto"
            data-instant={panel.instant || undefined}
            data-open={isOpen || undefined}
            onClickCapture={onPanelClickCapture}
            // Keeps focus (and the caret) in the field while a row, a pill or the panel itself is pressed.
            onMouseDown={(event) => event.preventDefault()}
          >
            {/* A new key on idle ↔ results replays the view's 120ms fade-in; per-keystroke updates keep the key. */}
            <div key={view} className="search-panel__view">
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
                variant="panel"
              />
            </div>
          </div>
        </Autocomplete>
        <SearchAnnouncement query={query} state={state} />
      </form>
    </div>
  );
}
