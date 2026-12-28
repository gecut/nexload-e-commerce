import type { ServerProps } from "payload";

import { Button } from "@payloadcms/ui";

import type { SearchableCollection } from "@/shared/lib";

import { CountRow } from "@/admin/widgets/count-row.comp";
import { WidgetCard } from "@/admin/widgets/widget-card.comp";
import { listUrl } from "@/admin/work-queues/list-url.util";
import { START_PAGE_LABEL, START_PAGE_PATH } from "@/shared/lib/daily-collections.constants";

import { findEverywhere, type FoundCount } from "./_find.service";
import { RefreshOnReturn } from "./_refresh-on-return.comp.client";

const SEARCH = "جست‌وجو";

const resultTitles: Record<SearchableCollection, string> = {
  "custom-orders": "سفارش اختصاصی",
  customers: "مشتری",
  inquiries: "پیام",
  "order-returns": "درخواست بازگرداندن کالا",
  orders: "سفارش",
};

type SearchResultsProps = { found: FoundCount[]; text: string };

/** One row for each list with a match, and for each one whose count failed. Each opens its list with the same search. */
function SearchResults({ found, text }: SearchResultsProps) {
  const rows = found.filter(({ count }) => count !== 0).map(({ collection, count }) => (
    <CountRow
      count={count}
      href={listUrl(collection, undefined, text)}
      key={collection}
      title={resultTitles[collection]}
      tone="neutral"
    />
  ));

  return (
    <WidgetCard empty="چیزی پیدا نشد. شماره یا نام را کامل بنویسید." title="نتیجه جست‌وجو">
      {rows.length > 0 && <ul className="widget-rows">{rows}</ul>}
    </WidgetCard>
  );
}

/**
 * Payload `beforeDashboard`: the title of the start page, one search for every order and person, and its results.
 *
 * The widgets get no address, so the search cannot be one of them. The form is a plain `GET`, without JavaScript.
 */
export async function StartPageHeader({ payload, permissions, searchParams, user }: ServerProps) {
  const text = [searchParams?.search ?? ""].flat()[0] ?? "";
  const found = text === "" ? null : await findEverywhere(payload, user, permissions, text);

  return (
    <div className="start-page">
      <RefreshOnReturn />
      <div>
        <h1 className="start-page__title">{START_PAGE_LABEL}</h1>
        <p className="start-page__help">کارهایی که منتظر شماست، به ترتیب اهمیت.</p>
      </div>
      <form action={START_PAGE_PATH} className="start-page__search" method="get" role="search">
        {/* The key empties the box when the menu opens the start page again. A refresh keeps what is typed. */}
        <input
          aria-label={SEARCH}
          autoComplete="off"
          className="start-page__input"
          defaultValue={text}
          enterKeyHint="search"
          key={text}
          name="search"
          placeholder="شماره سفارش، موبایل یا نام مشتری"
          type="search"
        />
        <Button margin={false} type="submit">{SEARCH}</Button>
      </form>
      {found && <SearchResults found={found} text={text} />}
    </div>
  );
}
