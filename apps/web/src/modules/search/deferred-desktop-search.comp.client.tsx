"use client";

import { useRef } from "react";

import { catalogResultsPath } from "@/shared/lib";
import { useLazyPart } from "@/shared/lib/client";
import { StandInSearchInput } from "@/shared/ui";

import type { SearchCategory } from "./_category-tiles.comp";

import {
  desktopFieldGroupClassName,
  desktopFieldIconClassName,
  desktopFieldInputClassName,
} from "./_desktop-field-look.constants";

const loadDesktopSearch = () => import("./desktop-search.comp.client").then((module) => module.DesktopSearch);

/**
 * The desktop search. A plain GET form with the same look stands in the server HTML and works on its own; the live field
 * with its suggestions comes after the page, or at once when somebody steps into the field, and goes on with the text.
 */
export function DeferredDesktopSearch({ categories }: { categories: readonly SearchCategory[] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { loaded, request } = useLazyPart(loadDesktopSearch, {
    handover: () => {
      const input = inputRef.current;

      return input ? { isFocused: document.activeElement === input, query: input.value } : undefined;
    },
    media: "(min-width: 64rem)",
  });

  if (loaded) return <loaded.Part categories={categories} takeOver={loaded.handover} />;

  return (
    <div className="header-search h-control relative hidden lg:block">
      <form action={catalogResultsPath} className="group/search pointer-events-none absolute inset-y-0 end-0" method="get" role="search">
        <div className="search-field search-field--primary w-full">
          <div className={`search-field__group ${desktopFieldGroupClassName}`}>
            {/* The icon of HeroUI's search field, so nothing changes when the live field takes over. */}
            <svg aria-hidden="true" className={`search-field__search-icon ${desktopFieldIconClassName}`} fill="none" viewBox="0 0 16 16">
              <path
                clipRule="evenodd"
                d="M11.5 7a4.5 4.5 0 1 1-9 0a4.5 4.5 0 0 1 9 0m-.82 4.74a6 6 0 1 1 1.06-1.06l2.79 2.79a.75.75 0 1 1-1.06 1.06z"
                fill="currentColor"
                fillRule="evenodd"
              />
            </svg>
            <StandInSearchInput
              ref={inputRef}
              aria-label="جست‌وجو در محصولات"
              className={`search-field__input ${desktopFieldInputClassName}`}
              name="q"
              onFocus={request}
              placeholder="جست‌وجو در محصولات"
            />
          </div>
        </div>
      </form>
    </div>
  );
}
