import type { ReactElement } from "react";

import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { catalogResultsHref } from "@/shared/lib";

import type { SearchCategory } from "./_category-tiles.comp";

import { SearchAnnouncement, SearchBody, type SearchBodyProps } from "./_body.comp.client";
import { normalizeSuggestionQuery, type ProductCard } from "./_suggestions.util";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

const markup = (element: ReactElement) =>
  renderToStaticMarkup(<AppRouterContext.Provider value={router}>{element}</AppRouterContext.Provider>);

function product(id: number, title: string, minimumPrice: number): ProductCard {
  return {
    brand: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    hasTierPricing: false,
    hoverImage: null,
    id,
    image: null,
    inStock: true,
    priceChange: null,
    prices: {
      basePrice: null,
      discountPercent: null,
      maximumPrice: minimumPrice,
      minimumPrice,
      minimumTierPrice: null,
      quantityPrices: [],
    },
    rating: null,
    slug: `hat-${id}`,
    title,
  };
}

const categories: SearchCategory[] = [
  { id: 1, image: null, slug: "caps", title: "کپ و بیسبالی" },
  { id: 2, image: null, slug: "beanies", title: "کلاه بافت" },
];

function render(props: Partial<SearchBodyProps> & Pick<SearchBodyProps, "query" | "state">) {
  return markup(
    <SearchBody
      categories={categories}
      onClearRecent={() => {}}
      onPickRecent={() => {}}
      recent={[]}
      variant="panel"
      {...props}
    />,
  );
}

test("ready state renders rows and the see-all link with the total", () => {
  const html = render({
    query: "نقابدار",
    state: {
      items: [product(1, "کلاه نقابدار دخترانه", 109000), product(2, "کلاه نقابدار لی", 239000)],
      query: "نقابدار",
      status: "ready",
      total: 24,
    },
  });

  assert.match(html, /href="\/shop\/hat-1"/);
  assert.match(html, /href="\/shop\/hat-2"/);
  assert.match(html, /href="\/shop\/results\?q=%D9%86%D9%82%D8%A7%D8%A8%D8%AF%D8%A7%D8%B1"/);
  assert.match(html, /دیدن همهٔ ۲۴ نتیجه برای «نقابدار»/);
  assert.match(html, /۱۰۹٬۰۰۰/);
});

test("the sheet shows the see-all link as a full-width button", () => {
  const html = render({
    query: "نقابدار",
    state: { items: [product(1, "کلاه نقابدار", 109000)], query: "نقابدار", status: "ready", total: 24 },
    variant: "sheet",
  });
  const link = html.match(/<a [^>]*href="\/shop\/results\?q=[^"]*"[^>]*>/)?.[0] ?? "";

  assert.match(link, /class="[^"]*\bw-full\b/);
});

test("the live region announces the suggestion count politely", () => {
  const html = markup(
    <SearchAnnouncement
      query="نقابدار"
      state={{ items: [product(1, "کلاه نقابدار", 109000), product(2, "نقابدار لی", 1000)], query: "نقابدار", status: "ready", total: 24 }}
    />,
  );

  assert.match(html, /<p [^>]*aria-live="polite"[^>]*>۲ پیشنهاد<\/p>/);
});

test("the body leaves the live region to its container, which mounts it before any text changes", () => {
  const html = render({ query: "کلاه", state: { query: "کلاه", status: "error" } });

  assert.doesNotMatch(html, /aria-live/);
});

test("results of an older query stay dimmed until the new ones arrive", () => {
  const html = render({
    query: "نقابدار دخ",
    state: { items: [product(1, "کلاه نقابدار", 109000)], query: "نقابدار", status: "ready", total: 1 },
  });

  assert.match(html, /role="listbox"[^>]*class="[^"]*\bopacity-60\b|class="[^"]*\bopacity-60\b[^"]*"[^>]*role="listbox"/);
});

test("empty state renders the not-found copy and category tiles", () => {
  const html = render({ query: "زرافه", state: { query: "زرافه", status: "empty" } });

  assert.match(html, /برای «زرافه» چیزی پیدا نشد\./);
  assert.match(html, /href="\/shop\/c\/caps"/);
  assert.match(html, /کلاه بافت/);
});

test("error state renders the error copy", () => {
  const html = render({ query: "کلاه", state: { query: "کلاه", status: "error" } });

  assert.match(html, /پیشنهادها الان در دسترس نیست\. Enter را بزنید تا همهٔ نتیجه‌ها را ببینید\./);
});

test("idle with no recent searches hides that section", () => {
  const html = render({ query: "", state: { status: "idle" } });

  assert.doesNotMatch(html, /جست‌وجوهای اخیر/);
  assert.match(html, /دسته‌ها/);
  assert.match(html, /href="\/shop\/c\/beanies"/);
});

test("idle with recent searches lists them with a clear action", () => {
  const html = render({ query: "", recent: ["شال", "کپ بچگانه"], state: { status: "idle" } });

  assert.match(html, /جست‌وجوهای اخیر/);
  assert.match(html, /پاک کردن/);
  assert.match(html, /کپ بچگانه/);
});

test("the copy quotes what the visitor typed; the link uses the normalized query", () => {
  const typed = "نقاب‌دار";
  const normalized = normalizeSuggestionQuery(typed) ?? "";
  const html = render({
    query: `${typed} `,
    state: { items: [product(1, "کلاه نقاب‌دار", 109000)], query: normalized, status: "ready", total: 24 },
  });

  assert.match(html, /دیدن همهٔ ۲۴ نتیجه برای «نقاب‌دار»/);
  assert.ok(html.includes(`href="${catalogResultsHref({ q: normalized })}"`));
});

test("the not-found copy quotes what the visitor typed", () => {
  const typed = "كلاه ABC ۱۲";
  const html = render({ query: typed, state: { query: normalizeSuggestionQuery(typed) ?? "", status: "empty" } });

  assert.match(html, /برای «كلاه ABC ۱۲» چیزی پیدا نشد\./);
});

test("the see-all option shows the keyboard accent bar and has no divider line", () => {
  const html = render({
    query: "کلاه",
    state: { items: [product(1, "کلاه", 1000)], query: "کلاه", status: "ready", total: 3 },
  });
  const option = html.match(/<a [^>]*role="option"[^>]*href="\/shop\/results\?q=[^"]*"[^>]*>/)?.[0] ?? "";

  assert.match(option, /\bdata-focus-visible:before:block\b/);
  assert.doesNotMatch(option, /\bafter:border-t\b/);
});

// Tag names from the start up to the listbox, with the absolute progress line removed: equal paths mean
// React keeps the same ListBox (and its virtual focus) when a slow load starts.
function pathToListBox(html: string): string[] {
  const withoutProgress = html.replace(/<div [^>]*data-search-progress[^>]*>.*?<\/div><\/div>/, "");
  const head = withoutProgress.slice(0, withoutProgress.indexOf('role="listbox"'));

  return [...head.matchAll(/<(\/?)([a-z]+)/g)].map(([, close, tag]) => `${close}${tag}`);
}

test("a slow load keeps the list, its see-all option and its tree position", () => {
  const items = [product(1, "کلاه نقابدار", 109000), product(2, "نقابدار لی", 1000)];
  const ready = render({ query: "نقابدار", state: { items, query: "نقابدار", status: "ready", total: 24 } });
  const loading = render({
    query: "نقابدار د",
    state: { previous: items, previousQuery: "نقابدار", previousTotal: 24, status: "loading" },
  });

  assert.match(loading, /data-search-progress/);
  assert.match(loading, /role="listbox"/);
  assert.match(loading, /دیدن همهٔ ۲۴ نتیجه/);
  assert.match(loading, /href="\/shop\/hat-2"/);
  assert.deepEqual(pathToListBox(loading), pathToListBox(ready));
});

test("a slow first load keeps the idle body under the progress line", () => {
  const html = render({
    query: "کل",
    recent: ["شال"],
    state: { previous: [], previousQuery: null, previousTotal: 0, status: "loading" },
  });

  assert.match(html, /data-search-progress/);
  assert.match(html, /جست‌وجوهای اخیر/);
  assert.match(html, /href="\/shop\/c\/caps"/);
});

test("a not-found for an older query is not shown or announced as the outcome of the new text", () => {
  const state = { query: "زرافه", status: "empty" } as const;
  const html = render({ query: "کلاه قرمز", state });
  const live = markup(<SearchAnnouncement query="کلاه قرمز" state={state} />);

  assert.doesNotMatch(html, /کلاه قرمز/);
  assert.match(html, /برای «زرافه» چیزی پیدا نشد\./);
  assert.match(live, /<p [^>]*aria-live="polite"[^>]*><\/p>/);
});

test("the live region announces a not-found for the text in the field", () => {
  const live = markup(<SearchAnnouncement query="زرافه " state={{ query: "زرافه", status: "empty" }} />);

  assert.match(live, />برای «زرافه» چیزی پیدا نشد\.<\/p>/);
});

test("a dimmed list's see-all label quotes the query its link and count belong to", () => {
  const html = render({
    query: "نقابدار دخ",
    state: { items: [product(1, "کلاه نقابدار", 109000)], query: "نقابدار", status: "ready", total: 24 },
  });

  assert.match(html, /دیدن همهٔ ۲۴ نتیجه برای «نقابدار»/);
  assert.doesNotMatch(html, /نقابدار دخ/);
  assert.ok(html.includes(`href="${catalogResultsHref({ q: "نقابدار" })}"`));
});

test("a slow load's see-all label quotes the query of the list still shown", () => {
  const html = render({
    query: "نقابدار د",
    state: { previous: [product(1, "کلاه نقابدار", 109000)], previousQuery: "نقابدار", previousTotal: 24, status: "loading" },
    variant: "sheet",
  });

  assert.match(html, /دیدن همهٔ ۲۴ نتیجه برای «نقابدار»/);
  assert.doesNotMatch(html, /نقابدار د»/);
  assert.ok(html.includes(`href="${catalogResultsHref({ q: "نقابدار" })}"`));
});
