"use client";

import { AltArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ListBox, ListBoxItem, Text } from "react-aria-components";
import { match } from "ts-pattern";

import { catalogResultsHref, catalogResultsPath, formatNumber } from "@/shared/lib";
import { LinkButton } from "@/shared/ui";

import { type SearchCategory, SearchCategoryTiles } from "./_category-tiles.comp";
import { optionClassName } from "./_option.constants";
import { SearchRecent } from "./_recent-searches.comp.client";
import { SearchResultRow } from "./_result-row.comp.client";
import { normalizeSuggestionQuery, type ProductCard, type SuggestionState } from "./_suggestions.util";

export type SearchBodyProps = {
  categories: readonly SearchCategory[];
  onClearRecent: () => void;
  onPickRecent: (term: string) => void;
  /** The raw text in the field; results of another query stay dimmed until the new ones arrive. */
  query: string;
  recent: readonly string[];
  state: SuggestionState;
  /** `panel`: the desktop popover. `sheet`: the full-screen mobile search. */
  variant: "panel" | "sheet";
};

const ERROR_COPY = "پیشنهادها الان در دسترس نیست. Enter را بزنید تا همهٔ نتیجه‌ها را ببینید.";

const notFoundCopy = (quoted: string) => `برای «${quoted}» چیزی پیدا نشد.`;

/**
 * The text an outcome quotes. The visitor's raw text only when it is the text the outcome belongs
 * to; while a newer text is still on its way, the outcome quotes its own (normalized) query, so the
 * copy never claims an outcome for text that was not searched and always agrees with its link.
 */
const quoteFor = (outcomeQuery: string, current: null | string, typed: string) => (outcomeQuery === current ? typed : outcomeQuery);

function announcement(state: SuggestionState, current: null | string, typed: string): string {
  return match(state)
    .with({ status: "ready" }, ({ items, query }) => (query === current ? `${formatNumber(items.length)} پیشنهاد` : ""))
    // A not-found for an older text is not announced again on every keystroke.
    .with({ status: "empty" }, ({ query }) => (query === current ? notFoundCopy(typed) : ""))
    .with({ status: "error" }, () => ERROR_COPY)
    .with({ status: "idle" }, { status: "loading" }, () => "")
    .exhaustive();
}

/** The sheet spans the phone, so its content sits on the 1.5rem page gutter; the panel is a popover. */
const bodyInset = (variant: SearchBodyProps["variant"]) =>
  match(variant).with("sheet", () => "px-6 py-4").with("panel", () => "p-4").exhaustive();

/** Rows keep a 0.5rem hover inset of their own, so the list pads 0.5rem less than the body. */
const listInset = (variant: SearchBodyProps["variant"]) =>
  match(variant).with("sheet", () => "px-4 py-2").with("panel", () => "p-2").exhaustive();

type ResultsProps = {
  dimmed: boolean;
  items: readonly ProductCard[];
  /** The normalized query the items belong to: it draws the highlight and builds the see-all link. */
  query: string;
  /** The text quoted in the see-all copy: always the text `query` came from (see `quoteFor`). */
  quoted: string;
  total: number;
  variant: SearchBodyProps["variant"];
};

/**
 * The suggestion list. Its React Aria `ListBox` takes virtual focus when a parent `Autocomplete`
 * wraps it, so ↑/↓ move through the rows while focus stays in the field. Dimming has no
 * transition: results update on every keystroke.
 */
function Results({ dimmed, items, query, quoted, total, variant }: ResultsProps) {
  const dim = dimmed ? "opacity-60" : "";
  const seeAllLabel = `دیدن همهٔ ${formatNumber(total)} نتیجه برای «${quoted}»`;
  const seeAllHref = catalogResultsHref({ q: query });
  const router = useRouter();
  const firstSlug = items[0]?.slug;

  // The rows are options of a list, not `next/link`, so nothing prefetches for them. The frame of one product is the frame
  // of all of them.
  useEffect(() => {
    router.prefetch(catalogResultsPath);
    if (firstSlug) router.prefetch(`/shop/${firstSlug}`);
  }, [firstSlug, router]);

  return (
    <>
      <ListBox aria-label="پیشنهادهای جست‌وجو" className={`flex flex-col ${listInset(variant)} outline-none ${dim}`}>
        {items.map((item) => <SearchResultRow key={item.id} product={item} query={query} />)}
        {variant === "panel" ? (
          // Flat language: space above the row sets it apart from the suggestions, not a divider.
          <ListBoxItem
            className={`${optionClassName} text-accent type-caption mt-3 min-h-control gap-2 font-semibold`}
            href={seeAllHref}
            id="see-all"
            textValue={seeAllLabel}
          >
            <Text className="min-w-0 flex-1 truncate" slot="label">{seeAllLabel}</Text>
            <AltArrowLeft aria-hidden="true" className="size-4 shrink-0" />
          </ListBoxItem>
        ) : null}
      </ListBox>
      {variant === "sheet" ? (
        <div className={`px-6 pt-2 pb-4 ${dim}`}>
          <LinkButton className="w-full" href={seeAllHref} size="lg" variant="secondary">
            <span className="min-w-0 truncate">{seeAllLabel}</span>
          </LinkButton>
        </div>
      ) : null}
    </>
  );
}

/**
 * What the search panel (desktop) and the search sheet (mobile) show under the field: recent
 * searches and categories before typing, then suggestions, the not-found copy or the error copy.
 * The container also mounts `SearchAnnouncement`, which announces each outcome.
 *
 * A slow load (past 300ms) only adds the absolute progress line: the list keeps its place in the
 * tree, so React keeps the same `ListBox` and its virtual focus.
 */
export function SearchBody({ categories, onClearRecent, onPickRecent, query, recent, state, variant }: SearchBodyProps) {
  const typed = query.trim();
  const current = normalizeSuggestionQuery(query);
  const tiles = <SearchCategoryTiles categories={categories} variant={variant} />;
  const idle = recent.length === 0 && categories.length === 0 ? null : (
    <div className={`flex flex-col gap-5 ${bodyInset(variant)}`}>
      {recent.length > 0 ? <SearchRecent onClear={onClearRecent} onPick={onPickRecent} terms={recent} /> : null}
      {tiles}
    </div>
  );

  return (
    <div className="relative">
      {state.status === "loading" ? (
        <div aria-hidden="true" className="bg-accent-soft absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden" data-search-progress="">
          <div className="catalog-progress-sweep bg-accent h-full w-1/3" />
        </div>
      ) : null}
      {match(state)
        .with({ status: "idle" }, () => idle)
        // Nothing listed yet (first load, or after a not-found or an error): the idle body stays under the line.
        .with({ status: "loading" }, ({ previous, previousQuery, previousTotal }) => (previous.length === 0 ? idle : (
          <Results
            dimmed
            items={previous}
            query={previousQuery ?? ""}
            quoted={quoteFor(previousQuery ?? "", current, typed)}
            total={previousTotal}
            variant={variant}
          />
        )))
        .with({ status: "ready" }, (ready) => (
          <Results
            dimmed={ready.query !== current}
            items={ready.items}
            query={ready.query}
            quoted={quoteFor(ready.query, current, typed)}
            total={ready.total}
            variant={variant}
          />
        ))
        .with({ status: "empty" }, (empty) => (
          <div className={`flex flex-col gap-5 ${bodyInset(variant)}`}>
            <p className="type-body wrap-anywhere">{notFoundCopy(quoteFor(empty.query, current, typed))}</p>
            {tiles}
          </div>
        ))
        .with({ status: "error" }, () => <p className={`text-muted type-body ${bodyInset(variant)}`}>{ERROR_COPY}</p>)
        .exhaustive()}
    </div>
  );
}

export type SearchAnnouncementProps = Pick<SearchBodyProps, "query" | "state">;

/**
 * The polite live region that announces each outcome («۶ پیشنهاد», not found, error). The container
 * mounts it once, outside the part that opens and closes: a region added together with its text is
 * not announced.
 */
export function SearchAnnouncement({ query, state }: SearchAnnouncementProps) {
  return (
    <p aria-live="polite" className="sr-only" role="status">
      {announcement(state, normalizeSuggestionQuery(query), query.trim())}
    </p>
  );
}
